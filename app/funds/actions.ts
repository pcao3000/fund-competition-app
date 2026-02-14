"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdmin } from "@/lib/auth";

/** 全角・半角とも1文字として数える（4文字まで） */
function charCount(str: string): number {
  return Array.from(str).length;
}

export type CreateFundState = { error?: string; id?: string };

export async function createFund(
  _prevState: CreateFundState,
  formData: FormData
): Promise<CreateFundState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const name = (formData.get("name") as string)?.trim();
  const short_name = (formData.get("short_name") as string)?.trim();
  const base_currency = (formData.get("base_currency") as string) || "JPY";
  const principal = Number(formData.get("principal"));

  if (!name || name.length === 0) {
    return { error: "ファンド名を入力してください。" };
  }
  if (!short_name || short_name.length === 0) {
    return { error: "ファンド略称を入力してください。（4文字まで）" };
  }
  if (charCount(short_name) > 4) {
    return { error: "ファンド略称は4文字までです。（全角・半角とも1文字）" };
  }
  if (Number.isNaN(principal) || principal < 0) {
    return { error: "元手は0以上の数値を入力してください。" };
  }

  const { data: fund, error } = await supabase
    .from("funds")
    .insert({
      owner_user_id: user.id,
      name,
      short_name,
      base_currency: base_currency as "JPY" | "USD",
      principal,
    })
    .select("id")
    .single();

  if (error) {
    return { error: error.message };
  }
  revalidatePath("/funds");
  revalidatePath("/");
  return { id: fund.id };
}

export async function updateFund(
  fundId: string,
  formData: FormData
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "ログインしてください。" };
  }

  const { data: fund } = await supabase
    .from("funds")
    .select("owner_user_id")
    .eq("id", fundId)
    .single();
  if (!fund) {
    return { error: "ファンドが見つかりません。" };
  }
  const canEdit = fund.owner_user_id === user.id || isAdmin(user.email);
  if (!canEdit) {
    return { error: "編集する権限がありません。" };
  }

  const name = (formData.get("name") as string)?.trim();
  const shortNameRaw = (formData.get("short_name") as string)?.trim();
  const base_currency = (formData.get("base_currency") as string) || "JPY";
  const principal = Number(formData.get("principal"));
  if (!name || name.length === 0) {
    return { error: "ファンド名を入力してください。" };
  }
  if (shortNameRaw && Array.from(shortNameRaw).length > 4) {
    return { error: "ファンド略称は4文字までです。" };
  }
  if (Number.isNaN(principal) || principal < 0) {
    return { error: "元手は0以上の数値を入力してください。" };
  }
  const short_name = shortNameRaw || null;

  const { error: err } = await supabase
    .from("funds")
    .update({
      name,
      short_name,
      base_currency: base_currency as "JPY" | "USD",
      principal,
      updated_at: new Date().toISOString(),
    })
    .eq("id", fundId);

  if (err) {
    return { error: err.message };
  }
  revalidatePath("/funds");
  revalidatePath(`/funds/${fundId}`);
  revalidatePath(`/funds/${fundId}/edit`);
  return {};
}

export async function deleteFund(fundId: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "ログインしてください。" };
  }

  const { data: fund } = await supabase
    .from("funds")
    .select("owner_user_id")
    .eq("id", fundId)
    .single();
  if (!fund) {
    return { error: "ファンドが見つかりません。" };
  }
  const isOwner = fund.owner_user_id === user.id;
  const admin = isAdmin(user.email);

  if (admin) {
    const adminClient = createAdminClient();
    const { error: err } = await adminClient.from("funds").delete().eq("id", fundId);
    if (err) {
      return { error: err.message };
    }
  } else if (isOwner) {
    const { error: err } = await supabase.from("funds").delete().eq("id", fundId);
    if (err) {
      return { error: err.message };
    }
  } else {
    return { error: "削除する権限がありません。" };
  }

  revalidatePath("/funds");
  redirect("/funds");
}

export async function addTransaction(
  fundId: string,
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "ログインしてください。" };
  }

  const { data: fund } = await supabase
    .from("funds")
    .select("id, owner_user_id, principal, base_currency")
    .eq("id", fundId)
    .single();
  if (!fund) {
    return { error: "ファンドが見つかりません。" };
  }
  const canEdit = fund.owner_user_id === user.id || isAdmin(user.email);
  if (!canEdit) {
    return { error: "取引を追加する権限がありません。" };
  }

  const security_master_id = (formData.get("security_master_id") as string)?.trim();
  const type = (formData.get("type") as string) === "sell" ? "sell" : "buy";
  const quantity = Number(formData.get("quantity"));
  const price_per_unit = Number(formData.get("price_per_unit"));
  const fee = Number(formData.get("fee")) || 0;
  const settlement_date = (formData.get("settlement_date") as string)?.trim();
  const comment = (formData.get("comment") as string)?.trim() || null;

  const { data: security } = await supabase
    .from("security_master")
    .select("currency")
    .eq("id", security_master_id)
    .single();
  if (!security) {
    return { error: "銘柄が見つかりません。" };
  }
  const price_currency = security.currency === "USD" ? "USD" : "JPY";
  const settlement_fx_rate_raw = formData.get("settlement_fx_rate");
  const settlement_fx_rate =
    settlement_fx_rate_raw !== null && settlement_fx_rate_raw !== ""
      ? Number(settlement_fx_rate_raw)
      : null;
  let payment_base_amount: number | null = null;
  if (type === "buy" && fund.base_currency !== price_currency) {
    if (settlement_fx_rate == null || Number.isNaN(settlement_fx_rate) || settlement_fx_rate <= 0) {
      return { error: "円建てファンドでドル建て購入する場合は「約定日の為替レート」を入力してください。" };
    }
    const amountInPriceCurrency = price_per_unit * quantity + fee;
    payment_base_amount = Math.round(amountInPriceCurrency * settlement_fx_rate);
  }

  if (!security_master_id) {
    return { error: "銘柄を選択してください。" };
  }
  if (Number.isNaN(quantity) || quantity <= 0) {
    return { error: "数量は0より大きい値を入力してください。" };
  }
  if (Number.isNaN(price_per_unit) || price_per_unit < 0) {
    return { error: "単価は0以上の値を入力してください。" };
  }
  if (Number.isNaN(fee) || fee < 0) {
    return { error: "手数料は0以上で入力してください。" };
  }
  if (!settlement_date) {
    return { error: "約定日を入力してください。" };
  }

  const { data: existingTxs } = await supabase
    .from("transactions")
    .select("security_master_id, type, quantity, price_per_unit, fee, price_currency, settlement_date, payment_base_amount")
    .eq("fund_id", fundId);

  const rows: { security_master_id: string; type: "buy" | "sell"; quantity: number; price_per_unit: number; fee: number; price_currency: string; settlement_date: string; payment_base_amount?: number | null }[] =
    (existingTxs ?? []).map((t) => ({
      security_master_id: t.security_master_id,
      type: t.type as "buy" | "sell",
      quantity: Number(t.quantity),
      price_per_unit: Number(t.price_per_unit),
      fee: Number(t.fee),
      price_currency: t.price_currency,
      settlement_date: t.settlement_date,
      payment_base_amount: t.payment_base_amount != null ? Number(t.payment_base_amount) : null,
    }));

  if (type === "sell") {
    const { getHoldingsAt } = await import("@/lib/fund-calc");
    const holdings = getHoldingsAt(rows, settlement_date);
    const holding = holdings.get(security_master_id) ?? 0;
    if (holding < quantity) {
      return { error: `約定日時点の保有数量（${holding}）を超える売却はできません。` };
    }
  } else {
    const { getCashAt } = await import("@/lib/fund-calc");
    const cash = getCashAt(rows, Number(fund.principal), fund.base_currency, settlement_date);
    const amount = price_per_unit * quantity + fee;
    const usePaymentBase = fund.base_currency !== price_currency;
    if (usePaymentBase) {
      const baseCash = fund.base_currency === "JPY" ? cash.jpy : cash.usd;
      const paymentBase = payment_base_amount ?? 0;
      if (baseCash < paymentBase) {
        return {
          error: `約定日時点の${fund.base_currency === "JPY" ? "円" : "ドル"}残高を超える購入はできません。`,
        };
      }
    } else {
      if (price_currency === "JPY") {
        if (cash.jpy < amount) {
          return {
            error: `約定日時点の円残高（¥${Math.floor(cash.jpy).toLocaleString()}）を超える購入はできません。`,
          };
        }
      } else {
        if (cash.usd < amount) {
          return {
            error: `約定日時点のドル残高（$${Math.round(cash.usd).toLocaleString()}）を超える購入はできません。`,
          };
        }
      }
    }
  }

  const insertPayload: {
    fund_id: string;
    security_master_id: string;
    type: string;
    quantity: number;
    price_per_unit: number;
    fee: number;
    price_currency: string;
    settlement_date: string;
    payment_base_amount?: number | null;
    comment?: string | null;
  } = {
    fund_id: fundId,
    security_master_id,
    type,
    quantity,
    price_per_unit,
    fee,
    price_currency,
    settlement_date,
  };
  if (type === "buy" && fund.base_currency !== price_currency && payment_base_amount != null && !Number.isNaN(payment_base_amount)) {
    insertPayload.payment_base_amount = payment_base_amount;
  }
  if (comment != null) insertPayload.comment = comment;
  const { error } = await supabase.from("transactions").insert(insertPayload);

  if (error) {
    return { error: error.message };
  }
  revalidatePath(`/funds/${fundId}`);
  revalidatePath(`/funds/${fundId}/transactions`);
  return { success: true };
}

export async function createSecurity(
  _prevState: unknown,
  formData: FormData
): Promise<{ error?: string; id?: string; symbol?: string; name_ja?: string; security_type?: string; currency?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "ログインしてください。" };
  }

  const symbol = (formData.get("symbol") as string)?.trim();
  const name_ja = (formData.get("name_ja") as string)?.trim();
  const security_type = (formData.get("security_type") as string) || "domestic_stock";
  const currency = (formData.get("currency") as string) === "USD" ? "USD" : "JPY";

  if (!symbol) {
    return { error: "シンボルを入力してください。" };
  }
  const validTypes = ["domestic_stock", "foreign_stock", "fund", "etf"];
  if (!validTypes.includes(security_type)) {
    return { error: "証券種別が不正です。" };
  }

  const { data: sec, error: insertError } = await supabase
    .from("security_master")
    .insert({
      symbol,
      name_ja: name_ja || null,
      security_type,
      currency,
    })
    .select("id, symbol, name_ja, security_type, currency")
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
      return { error: "このシンボルは既に登録されています。" };
    }
    return { error: insertError.message };
  }
  return {
    id: sec.id,
    symbol: sec.symbol,
    name_ja: sec.name_ja ?? undefined,
    security_type: sec.security_type,
    currency: sec.currency,
  };
}

export async function saveManualPrice(
  fundId: string,
  securityMasterId: string,
  snapshotDate: string,
  price: number
): Promise<{ error?: string; success?: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "ログインしてください。" };

  const { data: fund } = await supabase
    .from("funds")
    .select("owner_user_id")
    .eq("id", fundId)
    .single();
  if (!fund) return { error: "ファンドが見つかりません。" };
  const canEdit = fund.owner_user_id === user.id || isAdmin(user.email);
  if (!canEdit) return { error: "権限がありません。" };

  if (Number.isNaN(price) || price < 0) return { error: "価格は0以上で入力してください。" };

  const { error } = await supabase.from("security_price_snapshot").upsert(
    {
      security_master_id: securityMasterId,
      snapshot_date: snapshotDate,
      price,
      source: "manual",
    },
    { onConflict: "security_master_id,snapshot_date" }
  );
  if (error) return { error: error.message };
  revalidatePath(`/funds/${fundId}`);
  return { success: true };
}
