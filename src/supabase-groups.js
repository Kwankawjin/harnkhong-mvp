import { supabase } from "./supabase.js";
import { mapDatabaseGroup } from "./group-mapping.js";

function mapBundle({ group, members = [], approvals = [], events = [] }) {
  const names = {};
  const memberIds = members.map((member) => {
    names[member.user_id] = { id: member.user_id, name: member.display_name };
    return member.user_id;
  });
  const approved = Object.fromEntries(
    approvals.map((item) => [item.user_id, Number(item.revision)]),
  );
  return { group: mapDatabaseGroup(group, memberIds, approved, events), names };
}

function selectGroups(client, withReceipts, withClosing = true) {
  return client
    .from("groups")
    .select(
      `id,listing_id,owner_id,name,category,categories,images,details,visibility,capacity,product_satang,delivery_per_member_satang,service_satang,total_satang,revision,status,${withClosing ? "closed_at,last_cycle_number," : ""}admin_approved_revision,pricing_mode,billing_mode,cycle_anchor,pay_day,created_at,cycles:group_cycles(cycle_number,starts_at,ends_at,status,closed_from,total_satang,shares:group_cycle_members(user_id,seat_index,amount_satang,confirmed_at,payment_status,rejection_note${withReceipts ? ",received_at" : ""})),members:group_members(user_id,display_name,joined_at,approvals:group_approvals(revision)),events:group_events(revision,event_type,created_at)`,
    )
    .order("created_at", { ascending: false })
    .order("joined_at", { referencedTable: "members" })
    .order("id", { referencedTable: "events" });
}
/** Signed parcel photo links, kept for 50 minutes so a background refresh does not reload the picture. */
const parcelPhotoUrls = new Map();
async function signParcelPhotos(client, paths) {
  const missing = paths.filter((path) => !(parcelPhotoUrls.get(path)?.until > Date.now()));
  if (!missing.length) return;
  const { data } = await client.storage.from("parcel-photos").createSignedUrls(missing, 3600);
  for (const row of data || []) if (row.signedUrl) parcelPhotoUrls.set(row.path, { url: row.signedUrl, until: Date.now() + 50 * 60_000 });
}
export async function loadSupabaseGroups(client = supabase) {
  const [groupResult, productResult, shopResult] = await Promise.all([
      // Embed related rows so totals and membership come from one database snapshot.
      (async () => {
        let result = await selectGroups(client, true);
        // Before migration 20261120220000 there are no closing columns: load without them.
        if (result?.error && /closed_at|last_cycle_number/.test(String(result.error.message || "")))
          result = await selectGroups(client, true, false);
        // Before migration 20261120130000 there is no received_at column: load without it.
        return result?.error && String(result.error.message || "").includes("received_at")
          ? selectGroups(client, false, false)
          : result;
      })(),
      client
        .from("products")
        .select(
          "id,seller_id,title,category,kind,price_satang,art,mark,description,terms,details",
        )
        .eq("active", true),
      client.from("shops").select("id,name,intro,initials"),
    ]);
  for (const result of [groupResult, productResult, shopResult])
    if (result.error) throw result.error;
  const bundles = (groupResult.data || []).map((row) =>
    mapBundle({
      group: row,
      members: row.members || [],
      approvals: (row.members || []).flatMap((member) =>
        member.approvals
          ? [{ ...member.approvals, user_id: member.user_id }]
          : [],
      ),
      events: row.events || [],
    }),
  );
  const names = Object.assign({}, ...bundles.map((bundle) => bundle.names));
  const memberIds = [...new Set(Object.keys(names))];
  const paymentReportsByGroup = new Map();
  const receipts = new Map(); // who has the item, in groups I belong to (RLS)
  const myPayouts = new Map();
  const cycleHistory = new Map();
  // Shipping and problem reports (migration 20261120210000). Keys: "one" or the cycle number.
  const shipments = new Map();
  const disputes = new Map();
  const slips = new Map(); // groups I own: whose slip passed
  const parcels = new Map();
  const meetups = new Map();
  const meetAnswers = new Map(); // mine, or everyone's in groups I own
  const hidden = new Set();
  let currentUserId = null;
  if (memberIds.length && client.auth?.getSession) {
    const { data: sessionData, error: sessionError } =
      await client.auth.getSession();
    if (sessionError) throw sessionError;
    if (sessionData?.session?.user?.id) {
      const userId = sessionData.session.user.id;
      const [profileResult, paymentResult, receiptResult] = await Promise.all([
        client.from("profiles").select("id,display_name,bio,avatar_url").in("id", memberIds),
        client.from("group_payment_reports").select("group_id,revision,amount_satang,status,reported_at,transferred_at,slip_path,rejection_note").eq("user_id", userId),
        // Receipts table arrives with migration 20261120130000; until then there are none.
        (async () => {
          try {
            const result = await client.from("group_receipts").select("group_id,user_id");
            return result?.error ? { data: [] } : result || { data: [] };
          } catch {
            return { data: [] };
          }
        })(),
      ]);
      for (const row of receiptResult.data || []) {
        if (!receipts.has(row.group_id)) receipts.set(row.group_id, []);
        receipts.get(row.group_id).push(row.user_id);
      }
      currentUserId = userId;
      // Payouts to me as an owner (RLS returns only mine); none before migration 20261120120000.
      try {
        const payoutResult = await client.from("group_payouts").select("group_id,net_satang,paid_at,note,slip_path").eq("owner_id", userId).order("paid_at", { ascending: false });
        for (const row of payoutResult?.data || []) {
          if (!myPayouts.has(row.group_id)) myPayouts.set(row.group_id, []);
          myPayouts.get(row.group_id).push(row);
        }
      } catch {
        /* no payouts table yet */
      }
      try {
        const [shipResult, disputeResult] = await Promise.all([
          client.from("group_shipments").select("group_id,cycle_number,shipped_at,note"),
          client.from("group_disputes").select("id,group_id,cycle_number,user_id,reason,status,created_at,resolution_note"),
        ]);
        for (const row of shipResult?.error ? [] : shipResult?.data || []) {
          if (!shipments.has(row.group_id)) shipments.set(row.group_id, {});
          shipments.get(row.group_id)[row.cycle_number ?? "one"] = { at: row.shipped_at, note: row.note || "" };
        }
        for (const row of disputeResult?.error ? [] : disputeResult?.data || []) {
          if (!disputes.has(row.group_id)) disputes.set(row.group_id, []);
          disputes.get(row.group_id).push({ ...row, cycle: row.cycle_number ?? "one" });
        }
      } catch {
        /* tables arrive with migration 20261120210000 */
      }
      try {
        const [slipResult, parcelResult] = await Promise.all([
          client.rpc("my_group_slips"),
          client.from("group_parcels").select("group_id,cycle_number,user_id,carrier,tracking,photo_path,sent_at"),
        ]);
        for (const row of slipResult?.error ? [] : slipResult?.data || []) {
          if (!slips.has(row.group_id)) slips.set(row.group_id, {});
          slips.get(row.group_id)[row.user_id] = row.status;
        }
        const parcelRows = parcelResult?.error ? [] : parcelResult?.data || [];
        await signParcelPhotos(client, parcelRows.map((row) => row.photo_path));
        for (const row of parcelRows) {
          if (!parcels.has(row.group_id)) parcels.set(row.group_id, {});
          const rounds = parcels.get(row.group_id);
          (rounds[row.cycle_number ?? "one"] ??= {})[row.user_id] = { carrier: row.carrier, tracking: row.tracking, at: row.sent_at, photo: parcelPhotoUrls.get(row.photo_path)?.url || "" };
        }
      } catch {
        /* arrive with migration 20270102120000 */
      }
      try {
        const [meetResult, answerResult] = await Promise.all([
          client.from("group_meetups").select("group_id,place,spot,lat,lng,meet_at,updated_at"),
          client.from("group_meetup_members").select("group_id,user_id,state,updated_at"),
        ]);
        for (const row of meetResult?.error ? [] : meetResult?.data || [])
          meetups.set(row.group_id, { place: row.place, spot: row.spot || "", at: row.meet_at, setAt: row.updated_at, pin: row.lat === null ? null : { lat: Number(row.lat), lng: Number(row.lng) } });
        for (const row of answerResult?.error ? [] : answerResult?.data || []) {
          if (!meetAnswers.has(row.group_id)) meetAnswers.set(row.group_id, {});
          meetAnswers.get(row.group_id)[row.user_id] = { state: row.state, at: row.updated_at };
        }
      } catch {
        /* tables arrive with migration 20270102150000 */
      }
      try {
        const hiddenResult = await client.from("group_hidden").select("group_id").eq("user_id", userId);
        for (const row of hiddenResult?.error ? [] : hiddenResult?.data || []) hidden.add(row.group_id);
      } catch {
        /* table arrives with migration 20261120220000 */
      }
      // Cycle history (migration 20261120170000): the last 3 days, members only via RLS.
      try {
        const since = new Date(Date.now() - 3 * 86_400_000).toISOString();
        const historyResult = await client
          .from("group_cycle_history")
          .select("group_id,cycle_number,event,created_at")
          .gte("created_at", since)
          .order("created_at", { ascending: false });
        for (const row of historyResult?.data || []) {
          if (!cycleHistory.has(row.group_id)) cycleHistory.set(row.group_id, []);
          cycleHistory.get(row.group_id).push({ cycle: Number(row.cycle_number), event: row.event, at: row.created_at });
        }
      } catch {
        /* no history table yet */
      }
      if (profileResult.error) throw profileResult.error;
      if (paymentResult.error) throw paymentResult.error;
      const currentRevisions = new Map(
        bundles.map(({ group }) => [group.id, Number(group.revision)]),
      );
      for (const report of paymentResult.data || []) {
        if (Number(report.revision) === currentRevisions.get(report.group_id)) {
          paymentReportsByGroup.set(report.group_id, report);
        }
      }
      for (const profile of profileResult.data || []) {
        names[profile.id] = {
          ...names[profile.id],
          id: profile.id,
          name: profile.display_name || names[profile.id]?.name,
          bio: profile.bio || "",
          avatar: profile.avatar_url || "",
        };
      }
    }
  }
  return {
    groups: bundles.map((bundle) => ({
      ...bundle.group,
      paymentReport: paymentReportsByGroup.get(bundle.group.id) || null,
      receipts: receipts.get(bundle.group.id) || [],
      myReceipt: Boolean(receipts.get(bundle.group.id)?.includes(currentUserId)),
      payoutsReceived: myPayouts.get(bundle.group.id) || [],
      cycleHistory: cycleHistory.get(bundle.group.id) || [],
      shipments: shipments.get(bundle.group.id) || {},
      disputes: disputes.get(bundle.group.id) || [],
      memberSlips: slips.get(bundle.group.id) || {},
      parcels: parcels.get(bundle.group.id) || {},
      meetup: meetups.get(bundle.group.id) || null,
      meetAnswers: meetAnswers.get(bundle.group.id) || {},
      hiddenForMe: hidden.has(bundle.group.id),
    })),
    names,
    listings: [
      ...(productResult.data || []).map((row) => {
        const price = Number(row.price_satang);
        if (!Number.isSafeInteger(price) || price < 0)
          throw Object.assign(
            new Error("Product price exceeds supported amount"),
            { code: "groupTotalOutOfRange" },
          );
        return {
          id: row.id,
          sellerId: row.seller_id,
          title: row.title,
          category: row.category,
          kind: row.kind,
          price,
          art: row.art,
          mark: row.mark,
          description: row.description,
          terms: row.terms,
          productDetails: row.details || {},
        };
      }),
    ],
    sellers: (shopResult.data || []).map((row) => ({
      id: row.id,
      name: row.name,
      intro: row.intro,
      initials: row.initials,
    })),
  };
}

/** Totals and a few cards for the "groups so far" folder, private groups included but unnamed. */
export async function loadSupabaseGroupShowcase(client = supabase) {
  const { data, error } = await client.rpc("group_showcase", { p_limit: 4 });
  if (error) throw error;
  return data;
}
export async function resolveSupabaseInvite(groupId, token, userId) {
  if (!userId) return null;
  const { data, error } = await supabase.rpc("resolve_group_invite", {
    p_group: groupId,
    p_token: token,
  });
  if (error) throw error;
  if (!data) return null;
  const row = data;
  const members = row.members || [];
  const approvals = Object.entries(row.approvals || {}).map(
    ([user_id, revision]) => ({ user_id, revision }),
  );
  const history = (row.history || []).map((item) => ({
    revision: item.revision,
    event_type: item.event_type,
    created_at: item.created_at,
  }));
  const bundle = mapBundle({ group: row, members, approvals, events: history });
  return bundle;
}

async function runMutation(name, args, requestId = crypto.randomUUID()) {
  const { data, error } = await supabase.rpc(name, {
    ...args,
    p_request: requestId,
  });
  if (error) throw error;
  return data;
}

export async function createSupabaseGroup({
  product,
  details,
  name,
  categories,
  images = [],
  visibility,
  capacity,
  price,
  delivery,
  requestId,
}) {
  return runMutation(
    "create_group_from_form",
    {
      p_name: name,
      p_categories: categories,
      p_images: images,
      p_visibility: visibility,
      p_capacity: capacity,
      p_delivery: delivery,
      p_price: price,
      p_product: {
        title: product.title,
        category: product.category,
        type: product.productDetails?.type || "physical",
        description: product.description || "",
        terms: product.terms || "",
        productDetails: product.productDetails || {},
      },
      p_details: details,
    },
    requestId,
  );
}
export async function joinSupabaseGroup(groupId, token = null) {
  return runMutation("join_group", { p_group: groupId, p_token: token });
}
export async function leaveSupabaseGroup(groupId) {
  return runMutation("leave_group", { p_group: groupId });
}
export async function approveSupabaseGroup(groupId, revision) {
  return runMutation("approve_group", {
    p_group: groupId,
    p_revision: revision,
  });
}
export async function reportSupabaseGroupPayment(groupId, revision, slipPath, transferredAt) {
  const { data, error } = await supabase.rpc("report_group_payment_with_slip", {
    p_group: groupId,
    p_revision: revision,
    p_slip_path: slipPath,
    p_transferred_at: transferredAt,
  });
  if (error) throw error;
  return data;
}
export async function changeSupabaseDelivery(groupId, delivery) {
  return runMutation("change_group_delivery", {
    p_group: groupId,
    p_delivery: delivery,
  });
}
export async function updateSupabaseGroupDetails(
  groupId,
  { name, details, visibility, delivery },
) {
  return runMutation("update_group_details", {
    p_group: groupId,
    p_name: name,
    p_details: details,
    p_visibility: visibility,
    p_delivery: delivery,
  });
}
export async function transferSupabaseGroup(groupId, nextOwnerId) {
  return runMutation("transfer_group_owner", {
    p_group: groupId,
    p_next_owner: nextOwnerId,
  });
}
export async function removeSupabaseGroupMember(groupId, memberId) {
  return runMutation("remove_group_member", {
    p_group: groupId,
    p_member: memberId,
  });
}
export async function deleteSupabaseGroup(groupId) {
  return runMutation("delete_group", { p_group: groupId });
}
export async function getSupabaseInvite(groupId) {
  const { data, error } = await supabase.rpc("get_group_invite", {
    p_group: groupId,
  });
  if (error) throw error;
  return data;
}

// ---------------------------------------------------------------- monthly cycles
export async function startSupabaseCycle(groupId) {
  const { data, error } = await supabase.rpc("start_group_cycle", { p_group: groupId });
  if (error) throw error;
  return data;
}
/** Close ended months and open the next one; safe to call on every visit. */
export async function syncSupabaseCycles(groupId) {
  const { error } = await supabase.rpc("sync_group_cycles", { p_group: groupId });
  if (error) throw error;
}
export async function confirmSupabaseCycle(groupId, cycleNumber) {
  const { data, error } = await supabase.rpc("confirm_group_cycle", {
    p_group: groupId,
    p_cycle_number: cycleNumber,
  });
  if (error) throw error;
  return data;
}
const slipExtension = (file) =>
  ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" })[file?.type] || null;
async function uploadSlip(bucket, path, file) {
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}
export async function reportSupabaseCyclePayment(groupId, cycleNumber, userId, file, transferredAt) {
  const ext = slipExtension(file);
  if (!ext) throw Object.assign(new Error("invalid slip"), { code: "invalidSlip" });
  const path = await uploadSlip("cycle-payment-slips", `${userId}/${groupId}/${cycleNumber}/${crypto.randomUUID()}.${ext}`, file);
  const { data, error } = await supabase.rpc("report_group_cycle_payment", {
    p_group: groupId,
    p_cycle_number: cycleNumber,
    p_slip_path: path,
    p_transferred_at: transferredAt,
  });
  if (error) throw error;
  return data;
}

/** Ask the server to check my reported slip: "verified", "rejected" (with a reason) or "review" (an admin looks). */
export async function autoVerifySlip(groupId, kind, round) {
  const { data, error } = await supabase.functions.invoke("auto-verify-slip", { body: { groupId, kind, round } });
  if (error || !data?.status) return { status: "review", reason: "" };
  return data;
}
/** Admin only: payments of the last 14 days for the bell. */
export async function loadAdminPayments() {
  const { data, error } = await supabase.rpc("admin_recent_payments");
  return error ? [] : data || [];
}

// ---------------------------------------------------------------- Plus subscription
export async function loadSupabaseSubscription() {
  const { data, error } = await supabase.rpc("my_subscription");
  if (error) throw error;
  return data;
}
export async function reportSupabaseSubscriptionPayment(userId, file, transferredAt) {
  const ext = slipExtension(file);
  if (!ext) throw Object.assign(new Error("invalid slip"), { code: "invalidSlip" });
  const path = await uploadSlip("subscription-payment-slips", `${userId}/${crypto.randomUUID()}.${ext}`, file);
  const { data, error } = await supabase.rpc("report_subscription_payment", {
    p_slip_path: path,
    p_transferred_at: transferredAt,
  });
  if (error) throw error;
  return data;
}

// ---------------------------------------------------------------- escrow and promo
export async function confirmSupabaseReceipt(groupId) {
  const { data, error } = await supabase.rpc("confirm_group_receipt", { p_group: groupId });
  if (error) throw error;
  return data;
}
/** Owner: close a finished group (kept for records, gone from lists). */
export async function closeSupabaseGroup(groupId) {
  const { data, error } = await supabase.rpc("close_group", { p_group: groupId });
  if (error) throw error;
  return data;
}
/** Member: hide (or show again) a finished group in my list. */
export async function hideSupabaseGroup(groupId, hidden = true) {
  const { data, error } = await supabase.rpc("hide_group_for_me", { p_group: groupId, p_hidden: hidden });
  if (error) throw error;
  return data;
}
/** Owner of a monthly group: last cycle to run (null keeps going). */
export async function endSupabaseGroupAfterCycle(groupId, cycleNumber) {
  const { data, error } = await supabase.rpc("end_group_after_cycle", { p_group: groupId, p_cycle_number: cycleNumber });
  if (error) throw error;
  return data;
}
/** Owner: the goods were shipped / handed over. Starts the 7-day automatic receipt. */
export async function markSupabaseShipped(groupId, cycleNumber = null, note = "") {
  const { data, error } = await supabase.rpc("mark_group_shipped", { p_group: groupId, p_cycle_number: cycleNumber, p_note: note || null });
  if (error) throw error;
  return data;
}
/** Owner of a pickup group: place and time. Changing it asks everyone to agree again. */
export async function setSupabaseMeetup(groupId, { place, at, spot, pin }) {
  const { error } = await supabase.rpc("set_group_meetup", { p_group: groupId, p_place: place, p_at: at, p_spot: spot || "", p_lat: pin?.lat ?? null, p_lng: pin?.lng ?? null });
  if (error) throw error;
}
/** Member of a pickup group: agreed, seen (now pays) or declined. */
export async function answerSupabaseMeetup(groupId, answer) {
  const { error } = await supabase.rpc("answer_group_meetup", { p_group: groupId, p_state: answer });
  if (error) throw error;
}
/** Owner: one member's parcel, with its photo and tracking number. The last one marks the group as shipped. */
export async function sendSupabaseParcel(groupId, cycleNumber, memberId, { carrier, tracking, file }, ownerId) {
  const ext = slipExtension(file);
  if (!ext) throw Object.assign(new Error("invalid slip"), { code: "invalidSlip" });
  const path = await uploadSlip("parcel-photos", `${ownerId}/${groupId}/${crypto.randomUUID()}.${ext}`, file);
  const { data, error } = await supabase.rpc("send_group_parcel", { p_group: groupId, p_cycle_number: cycleNumber, p_member: memberId, p_carrier: carrier, p_tracking: tracking, p_photo_path: path });
  if (error) throw error;
  return data;
}
/** Member: something is wrong with the order. Freezes the payout until an admin settles it. */
export async function reportSupabaseProblem(groupId, cycleNumber, reason, photo = null, userId = null) {
  let path = null;
  if (photo) {
    const ext = slipExtension(photo);
    if (!ext) throw Object.assign(new Error("invalid slip"), { code: "invalidSlip" });
    path = await uploadSlip("problem-photos", `${userId}/${groupId}/${crypto.randomUUID()}.${ext}`, photo);
  }
  const { data, error } = await supabase.rpc("report_group_problem", { p_group: groupId, p_cycle_number: cycleNumber, p_reason: reason, p_photo_path: path });
  if (error) throw error;
  return data;
}
/** "รายงานปัญหา" from the account page; goes to the admin queue. */
export async function submitSupabaseAppProblem(topic, message) {
  const { data, error } = await supabase.rpc("submit_app_problem_report", {
    p_topic: topic,
    p_message: message,
    p_page: typeof location === "undefined" ? null : location.pathname,
    p_user_agent: typeof navigator === "undefined" ? null : navigator.userAgent,
  });
  if (error) throw error;
  return data;
}
export async function confirmSupabaseCycleReceipt(groupId, cycleNumber) {
  const { data, error } = await supabase.rpc("confirm_cycle_receipt", { p_group: groupId, p_cycle_number: cycleNumber });
  if (error) throw error;
  return data;
}
export async function redeemSupabasePromo(code) {
  const { data, error } = await supabase.rpc("redeem_promo_code", { p_code: code });
  if (error) throw error;
  return data;
}

// ---------------------------------------------------------------- owner payout account
export async function loadSupabasePayoutAccount(userId) {
  const columns = "method,promptpay_id,bank_name,account_number,account_name,updated_at";
  let { data, error } = await supabase.from("payout_accounts")
    .select(`${columns},qr_path`).eq("user_id", userId).maybeSingle();
  // qr_path arrives with migration 20261120200000; still show the account without it.
  if (error) ({ data, error } = await supabase.from("payout_accounts").select(columns).eq("user_id", userId).maybeSingle());
  if (error || !data) return null; // table arrives with migration 20261120140000
  if (data.qr_path) {
    const { data: signed } = await supabase.storage.from("payout-qr").createSignedUrl(data.qr_path, 3600);
    data.qr_url = signed?.signedUrl || null;
  }
  return data;
}
/** Upload a new QR image for my payout account (or remove it with file = null) and drop the old one. */
export async function saveSupabasePayoutQr(userId, file) {
  let path = null;
  if (file) {
    const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" })[file.type];
    if (!extension) throw new Error("invalid_payout_qr_type");
    path = `${userId}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("payout-qr").upload(path, file, {
      cacheControl: "3600", upsert: false, contentType: file.type,
    });
    if (uploadError) throw uploadError;
  }
  const { data, error } = await supabase.rpc("set_my_payout_qr", { p_qr_path: path });
  if (error) {
    if (path) await supabase.storage.from("payout-qr").remove([path]);
    throw error;
  }
  if (data?.previous && data.previous !== path) await supabase.storage.from("payout-qr").remove([data.previous]);
  return data;
}
export async function saveSupabasePayoutAccount({ method, accountName, promptpayId, bankName, accountNumber }) {
  const { data, error } = await supabase.rpc("set_my_payout_account", {
    p_method: method,
    p_account_name: accountName,
    p_promptpay_id: promptpayId || null,
    p_bank_name: bankName || null,
    p_account_number: accountNumber || null,
  });
  if (error) throw error;
  return data;
}

export async function openPayoutSlip(path) {
  const { data, error } = await supabase.storage.from("payout-slips").createSignedUrl(path, 300);
  if (error) throw error;
  return data.signedUrl;
}

/** Change a monthly group's pay day (owner only, before the first cycle starts). */
export async function setSupabaseGroupPayDay(groupId, payDay) {
  const { error } = await supabase.rpc("set_group_pay_day", { p_group: groupId, p_pay_day: payDay });
  if (error) throw error;
}

/** Current admin announcements (newest first); none before migration 20261124110000. */
export async function loadSupabaseAnnouncements() {
  const { data, error } = await supabase
    .from("system_announcements")
    .select("id,title,body,created_at,expires_at")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) return [];
  return data || [];
}

/** Notification ids this person has read on any device. */
export async function loadSupabaseNoteReads() {
  const { data, error } = await supabase.from("notification_reads").select("note_id").limit(1000);
  if (error) return [];
  return (data || []).map((row) => row.note_id);
}

export async function markSupabaseNotesRead(ids) {
  if (!ids.length) return;
  for (let i = 0; i < ids.length; i += 200) {
    const { error } = await supabase.rpc("mark_notifications_read", { p_ids: ids.slice(i, i + 200) });
    if (error) throw error;
  }
}
