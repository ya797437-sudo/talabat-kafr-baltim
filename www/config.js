/*
 * إعدادات الربط السحابي (Supabase) لتطبيق طلبات كفر الشيخ وبلطيم
 *
 * الوضع الافتراضي "local": يحفظ كل البيانات على الجهاز للتجربة الفورية.
 * للتشغيل الفعلي أونلاين مع العملاء والكباتن:
 * 1) أنشئ مشروع مجاني على https://supabase.com
 * 2) شغّل ملف supabase/schema.sql داخل SQL Editor
 * 3) ضع رابط المشروع والمفتاح العام (anon public key) بالأسفل وغيّر mode إلى "supabase"
 */
window.APP_CONFIG = {
  mode: "local", // "local" | "supabase"
  supabaseUrl: "",
  supabaseAnonKey: "",
  appVersion: "1.0.0",
  packageId: "com.talabatkfs.baltim",
  whatsappCountryCode: "20"
};
