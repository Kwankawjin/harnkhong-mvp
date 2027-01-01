// Checks the signed-in member's own reported slip with SlipOK and, when it passes, marks it paid.
//
// The browser only says which group and round. The amount, the slip file and the result all come
// from the server, so a member cannot claim that a slip passed. SlipOK's keys stay on Vercel:
// this function asks the website's own /api/verify-slip. Anything unclear is left for an admin.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import { createClient } from "npm:@supabase/supabase-js@2.118.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2.118.0/cors";
import { encodeBase64 } from "jsr:@std/encoding@1/base64";
import { decideSlip } from "./rules.js";

const SLIP_CHECK_URL = "https://harnkhong.vercel.app/api/verify-slip";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const env = (name: string) => (Deno.env.get(name) || "").trim();
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: corsHeaders });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: { user }, error: userError } = await db.auth.getUser(token);
    if (userError || !user) return reply({ error: "authentication_required" }, 401);

    const body = await req.json().catch(() => ({}));
    const groupId = String(body.groupId || "");
    const round = Number(body.round);
    const monthly = body.kind === "cycle";
    if (!UUID_RE.test(groupId) || !Number.isSafeInteger(round) || round < 1) return reply({ error: "invalid_request" }, 400);

    let row: { id?: string; amount_satang: number; slip_path: string | null } | null = null;
    if (monthly) {
      const { data: cycle } = await db.from("group_cycles").select("id").eq("group_id", groupId).eq("cycle_number", round).maybeSingle();
      if (cycle) {
        ({ data: row } = await db.from("group_cycle_members").select("amount_satang,slip_path")
          .eq("cycle_id", cycle.id).eq("user_id", user.id).eq("payment_status", "reported").maybeSingle());
      }
    } else {
      ({ data: row } = await db.from("group_payment_reports").select("id,amount_satang,slip_path")
        .eq("group_id", groupId).eq("user_id", user.id).eq("revision", round).eq("status", "reported").maybeSingle());
    }
    if (!row?.slip_path) return reply({ error: "payment_not_pending" }, 409);
    const { data: member } = await db.from("group_members").select("joined_at").eq("group_id", groupId).eq("user_id", user.id).maybeSingle();

    let result = null;
    const { data: file } = await db.storage.from(monthly ? "cycle-payment-slips" : "group-payment-slips").download(row.slip_path);
    if (file && member) {
      result = await fetch(SLIP_CHECK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: encodeBase64(new Uint8Array(await file.arrayBuffer())),
          mimeType: file.type || "image/jpeg",
          filename: row.slip_path.split("/").pop(),
          expectedAmountSatang: Number(row.amount_satang),
        }),
        signal: AbortSignal.timeout(20_000),
      }).then((res) => (res.ok ? res.json() : null)).catch(() => null);
    }
    let { action, reason } = decideSlip(result, { amountSatang: Number(row.amount_satang), joinedAt: member?.joined_at });

    // verified_by is the member's own id, so automatic checks can be told apart from an admin's.
    const args = { p_group: groupId, p_cycle_number: round, p_user: user.id, p_verified_by: user.id };
    if (action === "verify") {
      const { error } = monthly
        ? await db.rpc("verify_group_cycle_payment", args)
        : await db.rpc("verify_group_payment_report", { p_payment_id: row.id, p_verified_by: user.id });
      if (error) action = "review";
    } else if (action === "reject") {
      const { error } = monthly
        ? await db.rpc("reject_group_cycle_payment", { ...args, p_note: reason })
        : await db.rpc("reject_group_payment_report", { p_payment_id: row.id, p_rejected_by: user.id, p_rejection_note: reason });
      if (error) action = "review";
    }
    if (action === "review") {
      const { error } = await db.rpc("notify_admin_slip_review", { p_group: groupId, p_user: user.id, p_reason: reason });
      if (error) console.error("Could not notify the admin", error.message);
    }
    return reply({ status: { verify: "verified", reject: "rejected", review: "review" }[action], reason });
  } catch (error) {
    console.error("auto-verify-slip failed", error);
    return reply({ status: "review", reason: "" });
  }
});
