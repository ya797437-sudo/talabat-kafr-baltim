/*
 * Lightweight Supabase REST Adapter (No build step required)
 * Supports loading/saving app state, real-time polling fallback, and native phone/WhatsApp helpers.
 */
window.TalabatCloud = (() => {
  function getConfig() {
    const base = window.APP_CONFIG || {};
    try {
      const saved = JSON.parse(localStorage.getItem("talabat_cloud_override_v1") || "null");
      if (saved && saved.supabaseUrl && saved.supabaseAnonKey) {
        return { ...base, ...saved };
      }
    } catch (_) {}
    return base;
  }

  function isCloudEnabled() {
    const c = getConfig();
    return c.mode === "supabase" && Boolean(c.supabaseUrl) && Boolean(c.supabaseAnonKey);
  }

  function headers() {
    const c = getConfig();
    return {
      "Content-Type": "application/json",
      apikey: c.supabaseAnonKey,
      Authorization: `Bearer ${c.supabaseAnonKey}`,
      Prefer: "return=representation"
    };
  }

  async function request(path, options = {}) {
    const c = getConfig();
    const res = await fetch(`${c.supabaseUrl.replace(/\/$/, "")}/rest/v1/${path}`, {
      ...options,
      headers: { ...headers(), ...(options.headers || {}) }
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`Supabase HTTP ${res.status}: ${txt}`);
    }
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  async function pullSnapshot() {
    if (!isCloudEnabled()) return null;
    try {
      const rows = await request("app_state?id=eq.main&select=payload,updated_at");
      return rows && rows[0] ? rows[0].payload : null;
    } catch (err) {
      console.warn("Cloud pull failed, using local cache:", err);
      return null;
    }
  }

  async function pushSnapshot(payload) {
    if (!isCloudEnabled()) return false;
    try {
      await request("app_state?on_conflict=id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ id: "main", payload, updated_at: new Date().toISOString() })
      });
      return true;
    } catch (err) {
      console.warn("Cloud push failed:", err);
      return false;
    }
  }

  async function upsertOrder(order) {
    if (!isCloudEnabled()) return false;
    try {
      await request("orders?on_conflict=id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({
          id: order.id,
          store_id: order.storeId,
          store_name: order.storeName,
          customer_name: order.customerName,
          customer_phone: order.customerPhone,
          city: order.city,
          zone_name: order.zoneName,
          address: order.address,
          payment_method: order.paymentMethod,
          notes: order.notes || "",
          items: order.items,
          subtotal: order.subtotal,
          delivery_fee: order.deliveryFee,
          discount: order.discount,
          promo_code: order.promoCode || "",
          total: order.total,
          commission_rate: order.commissionRate || 12,
          status: order.status,
          driver_id: order.driverId || null,
          created_at: order.createdAt
        })
      });
      return true;
    } catch (err) {
      console.warn("Order cloud sync failed:", err);
      return false;
    }
  }

  function formatEgyptianWhatsApp(phone) {
    const digits = String(phone || "").replace(/\D/g, "");
    if (!digits) return "";
    if (digits.startsWith("20")) return digits;
    if (digits.startsWith("0")) return `20${digits.slice(1)}`;
    return `20${digits}`;
  }

  function whatsappUrl(phone, message = "") {
    const intl = formatEgyptianWhatsApp(phone);
    if (!intl) return "#";
    const text = message ? `?text=${encodeURIComponent(message)}` : "";
    return `https://wa.me/${intl}${text}`;
  }

  function telUrl(phone) {
    const digits = String(phone || "").replace(/\D/g, "");
    return digits ? `tel:${digits}` : "#";
  }

  return {
    getConfig,
    isCloudEnabled,
    pullSnapshot,
    pushSnapshot,
    upsertOrder,
    whatsappUrl,
    telUrl
  };
})();
