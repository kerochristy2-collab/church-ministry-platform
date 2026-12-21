/**
 * منصة خدمة مدارس الأحد — Supabase Cloud Storage Adapter
 * بديل آمن ومستقل لـ Firebase Realtime Database يعتمد على PostgreSQL + Row Level Security (RLS)
 *
 * طريقة التفعيل:
 * 1. أنشئ مشروعاً مجانياً على https://supabase.com
 * 2. نفّذ ملف supabase/schema.sql في SQL Editor
 * 3. أضف رابط المشروع (SUPABASE_URL) والمفتاح العام (SUPABASE_ANON_KEY) أدناه
 */

(function (global) {
    const SUPABASE_CONFIG = {
        url: '',      // مثال: 'https://xxxxxxxxxxxx.supabase.co'
        anonKey: ''   // المفتاح العام من Project Settings -> API
    };

    let sbClient = null;

    function isConfigured() {
        return Boolean(SUPABASE_CONFIG.url && SUPABASE_CONFIG.anonKey && global.supabase && typeof global.supabase.createClient === 'function');
    }

    function initSupabaseCloud(customConfig) {
        if (customConfig && customConfig.url) SUPABASE_CONFIG.url = customConfig.url;
        if (customConfig && customConfig.anonKey) SUPABASE_CONFIG.anonKey = customConfig.anonKey;
        if (!isConfigured()) return null;
        sbClient = global.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, {
            auth: {
                persistSession: true,
                autoRefreshToken: true
            }
        });
        return sbClient;
    }

    // البحث عن الكنيسة بالكود السري فقط عبر RPC آمن (بدون كشف قائمة الكنائس الأخرى)
    async function resolveChurchByCodeSupabase(code) {
        if (!sbClient) throw new Error('Supabase client not initialized');
        const clean = String(code || '').trim().toUpperCase();
        if (!clean) return null;
        const { data, error } = await sbClient.rpc('resolve_church_by_code', { p_code: clean });
        if (error) throw error;
        return Array.isArray(data) && data.length > 0 ? data[0] : null;
    }

    // تحميل بيانات الكنيسة المعزولة (محمي بـ RLS على مستوى السيرفر)
    async function loadChurchStateSupabase(churchId) {
        if (!sbClient) throw new Error('Supabase client not initialized');
        const { data, error } = await sbClient
            .from('church_states')
            .select('payload, version, updated_at')
            .eq('church_id', String(churchId))
            .maybeSingle();
        if (error) throw error;
        return data ? data.payload : null;
    }

    // حفظ بيانات الكنيسة المعزولة مع تحديث رقم الإصدار
    async function saveChurchStateSupabase(churchId, payload) {
        if (!sbClient) throw new Error('Supabase client not initialized');
        const { error } = await sbClient
            .from('church_states')
            .upsert({
                church_id: String(churchId),
                payload,
                updated_at: new Date().toISOString()
            }, { onConflict: 'church_id' });
        if (error) throw error;
        return true;
    }

    // حفظ ملاحظة افتقاد سرية (محمية بـ RLS للخدام وأمين الخدمة فقط)
    async function savePrivateFollowupLogSupabase(entry) {
        if (!sbClient) throw new Error('Supabase client not initialized');
        const { error } = await sbClient.from('followup_logs').insert(entry);
        if (error) throw error;
        return true;
    }

    global.SundaySchoolSupabase = {
        isConfigured,
        initSupabaseCloud,
        resolveChurchByCodeSupabase,
        loadChurchStateSupabase,
        saveChurchStateSupabase,
        savePrivateFollowupLogSupabase
    };
})(window);
