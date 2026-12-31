/**
 * BirrStore canonical seed plan (ST-1, 22 Rojab 1448 AH). BismiLLAH.
 *
 * Complete storefront collections for the Storelink beta storefront — consumed by
 * scripts/seed.mjs through the coslayer seedBucket helper (dedupe-intelligent,
 * idempotent). Every doc carries a stable natural key so re-runs never duplicate.
 * The dashboard owner account's email/password come from env at seed time
 * (BIRRSTORE_ADMIN_EMAIL / BIRRSTORE_ADMIN_PASSWORD) — never committed.
 */

const now = '2026-12-31T00:00:00.000Z';

export const seedPlan = {
  collections: [
    {
      name: 'stores',
      keyField: 'slug',
      docs: [
        {
          id: 'st_nova_main', slug: 'nova-main', name: 'Nova Gadgets', owner: 'Amina Yusuf',
          tagline: 'Smart devices and everyday tech, delivered across Nigeria.',
          status: 'active', currency: 'NGN', theme: 'aurora',
          domain: 'nova.storelink.app', country: 'NG',
          createdAt: now, updatedAt: now,
        },
        {
          id: 'st_kano_fabrics', slug: 'kano-fabrics', name: 'Kano Fabrics House', owner: 'Sani Bello',
          tagline: 'Premium wax prints and bridal aso-ebi, straight from Kano.',
          status: 'active', currency: 'NGN', theme: 'heritage',
          domain: 'kano.storelink.app', country: 'NG',
          createdAt: now, updatedAt: now,
        },
        {
          id: 'st_lagos_roast', slug: 'lagos-roast', name: 'Lagos Roast Coffee', owner: 'Tunde Adeleke',
          tagline: 'Small-batch roasted beans from the Obudu highlands.',
          status: 'draft', currency: 'NGN', theme: 'warmth',
          domain: 'roast.storelink.app', country: 'NG',
          createdAt: now, updatedAt: now,
        },
      ],
    },
    {
      name: 'collections',
      keyField: 'slug',
      docs: [
        { id: 'cl_phones', slug: 'phones-tablets', name: 'Phones & Tablets', store: 'st_nova_main', kind: 'manual', description: 'Flagship phones, tablets and accessories.', sortOrder: 1, createdAt: now },
        { id: 'cl_audio', slug: 'audio', name: 'Audio', store: 'st_nova_main', kind: 'manual', description: 'Earbuds, headphones and speakers.', sortOrder: 2, createdAt: now },
        { id: 'cl_power', slug: 'power', name: 'Power & Charging', store: 'st_nova_main', kind: 'manual', description: 'Power banks, chargers and solar kits.', sortOrder: 3, createdAt: now },
        { id: 'cl_wax', slug: 'wax-prints', name: 'Wax Prints', store: 'st_kano_fabrics', kind: 'manual', description: 'Six-yard wax prints in seasonal palettes.', sortOrder: 1, createdAt: now },
        { id: 'cl_aseobi', slug: 'aso-ebi', name: 'Aso-Ebi Sets', store: 'st_kano_fabrics', kind: 'manual', description: 'Matching family sets for ceremonies.', sortOrder: 2, createdAt: now },
        { id: 'cl_beans', slug: 'coffee-beans', name: 'Coffee Beans', store: 'st_lagos_roast', kind: 'manual', description: 'Whole beans and grind-to-order.', sortOrder: 1, createdAt: now },
      ],
    },
    {
      name: 'products',
      keyField: 'sku',
      docs: [
        { id: 'pr_nova_01', sku: 'NG-PX9-256', title: 'NovaPixel X9 256GB', store: 'st_nova_main', collection: 'cl_phones', price: 485000, compareAt: 520000, currency: 'NGN', stock: 34, status: 'live', description: '6.7" AMOLED, 5000mAh, dual-SIM flagship with a 108MP camera.', createdAt: now },
        { id: 'pr_nova_02', sku: 'NG-PX9-LITE', title: 'NovaPixel X9 Lite', store: 'st_nova_main', collection: 'cl_phones', price: 218500, compareAt: 240000, currency: 'NGN', stock: 78, status: 'live', description: 'The X9 experience at a student-friendly price.', createdAt: now },
        { id: 'pr_nova_03', sku: 'NG-TAB-A8', title: 'NovaTab A8 LTE', store: 'st_nova_main', collection: 'cl_phones', price: 165000, compareAt: null, currency: 'NGN', stock: 21, status: 'live', description: '10.4" LTE tablet with kids mode and stylus support.', createdAt: now },
        { id: 'pr_nova_04', sku: 'NG-BUDS-PRO', title: 'NovaBuds Pro ANC', store: 'st_nova_main', collection: 'cl_audio', price: 47500, compareAt: 55000, currency: 'NGN', stock: 142, status: 'live', description: 'Hybrid ANC earbuds with 32h case battery.', createdAt: now },
        { id: 'pr_nova_05', sku: 'NG-BOOM-MINI', title: 'NovaBoom Mini speaker', store: 'st_nova_main', collection: 'cl_audio', price: 32000, compareAt: null, currency: 'NGN', stock: 65, status: 'live', description: 'Pocket speaker, IPX7, 18h playtime.', createdAt: now },
        { id: 'pr_nova_06', sku: 'NG-POWER-20K', title: 'NovaCharge 20K power bank', store: 'st_nova_main', collection: 'cl_power', price: 27500, compareAt: 31000, currency: 'NGN', stock: 96, status: 'live', description: '20000mAh, 22.5W fast output, three ports.', createdAt: now },
        { id: 'pr_nova_07', sku: 'NG-SOLAR-60', title: 'NovaSolar 60W kit', store: 'st_nova_main', collection: 'cl_power', price: 89000, compareAt: null, currency: 'NGN', stock: 12, status: 'live', description: 'Foldable 60W panel with MPPT controller.', createdAt: now },
        { id: 'pr_kano_01', sku: 'KF-WAX-SIX-001', title: 'Holland wax six-yard — Emerald Fan', store: 'st_kano_fabrics', collection: 'cl_wax', price: 14500, compareAt: 16000, currency: 'NGN', stock: 210, status: 'live', description: 'Classic emerald fan pattern, guaranteed real wax.', createdAt: now },
        { id: 'pr_kano_02', sku: 'KF-WAX-SIX-002', title: 'Holland wax six-yard — Indigo Crown', store: 'st_kano_fabrics', collection: 'cl_wax', price: 15200, compareAt: null, currency: 'NGN', stock: 164, status: 'live', description: 'Deep indigo ceremonial print with gold accents.', createdAt: now },
        { id: 'pr_kano_03', sku: 'KF-ASEOBI-SET-7', title: 'Aso-Ebi family set (7 pieces)', store: 'st_kano_fabrics', collection: 'cl_aseobi', price: 96000, compareAt: 105000, currency: 'NGN', stock: 28, status: 'live', description: 'Coordinated set for seven, lace-trimmed.', createdAt: now },
        { id: 'pr_roast_01', sku: 'LR-BEANS-500', title: 'Obudu highlands beans 500g', store: 'st_lagos_roast', collection: 'cl_beans', price: 8500, compareAt: null, currency: 'NGN', stock: 0, status: 'draft', description: 'Medium roast, notes of cocoa and orange peel.', createdAt: now },
      ],
    },
    {
      name: 'customers',
      keyField: 'email',
      docs: [
        { id: 'cu_0001', email: 'fatima.abubakar@example.ng', name: 'Fatima Abubakar', phone: '+2348031110001', city: 'Kano', store: 'st_kano_fabrics', ordersCount: 4, lifetimeValue: 214000, createdAt: now },
        { id: 'cu_0002', email: 'chinedu.okafor@example.ng', name: 'Chinedu Okafor', phone: '+2348022220002', city: 'Lagos', store: 'st_nova_main', ordersCount: 7, lifetimeValue: 1432500, createdAt: now },
        { id: 'cu_0003', email: 'blessing.eze@example.ng', name: 'Blessing Eze', phone: '+2348013330003', city: 'Enugu', store: 'st_nova_main', ordersCount: 2, lifetimeValue: 95000, createdAt: now },
        { id: 'cu_0004', email: 'maryam.sani@example.ng', name: 'Maryam Sani', phone: '+2348064440004', city: 'Abuja', store: 'st_kano_fabrics', ordersCount: 3, lifetimeValue: 189000, createdAt: now },
        { id: 'cu_0005', email: 'segun.alabi@example.ng', name: 'Segun Alabi', phone: '+2348075550005', city: 'Ibadan', store: 'st_nova_main', ordersCount: 1, lifetimeValue: 32000, createdAt: now },
      ],
    },
    {
      name: 'orders',
      keyField: 'number',
      docs: [
        { id: 'or_1001', number: 'ORD-1001', store: 'st_nova_main', customer: 'cu_0002', items: 2, total: 532500, currency: 'NGN', status: 'fulfilled', channel: 'web', placedAt: '2026-12-18T09:24:00.000Z', createdAt: now },
        { id: 'or_1002', number: 'ORD-1002', store: 'st_kano_fabrics', customer: 'cu_0001', items: 3, total: 44200, currency: 'NGN', status: 'fulfilled', channel: 'whatsapp', placedAt: '2026-12-19T14:05:00.000Z', createdAt: now },
        { id: 'or_1003', number: 'ORD-1003', store: 'st_nova_main', customer: 'cu_0003', items: 1, total: 47500, currency: 'NGN', status: 'paid', channel: 'web', placedAt: '2026-12-26T11:41:00.000Z', createdAt: now },
        { id: 'or_1004', number: 'ORD-1004', store: 'st_kano_fabrics', customer: 'cu_0004', items: 1, total: 96000, currency: 'NGN', status: 'pending', channel: 'instagram', placedAt: '2026-12-29T17:22:00.000Z', createdAt: now },
        { id: 'or_1005', number: 'ORD-1005', store: 'st_nova_main', customer: 'cu_0005', items: 1, total: 27500, currency: 'NGN', status: 'paid', channel: 'web', placedAt: '2026-12-30T08:10:00.000Z', createdAt: now },
      ],
    },
    {
      name: 'order_items',
      keyField: 'id',
      docs: [
        { id: 'oi_1001a', order: 'or_1001', product: 'pr_nova_01', sku: 'NG-PX9-256', qty: 1, unitPrice: 485000, currency: 'NGN', createdAt: now },
        { id: 'oi_1001b', order: 'or_1001', product: 'pr_nova_04', sku: 'NG-BUDS-PRO', qty: 1, unitPrice: 47500, currency: 'NGN', createdAt: now },
        { id: 'oi_1002a', order: 'or_1002', product: 'pr_kano_01', sku: 'KF-WAX-SIX-001', qty: 2, unitPrice: 14500, currency: 'NGN', createdAt: now },
        { id: 'oi_1002b', order: 'or_1002', product: 'pr_kano_03', sku: 'KF-ASEOBI-SET-7', qty: 1, unitPrice: 96000, currency: 'NGN', createdAt: now },
        { id: 'oi_1003a', order: 'or_1003', product: 'pr_nova_04', sku: 'NG-BUDS-PRO', qty: 1, unitPrice: 47500, currency: 'NGN', createdAt: now },
        { id: 'oi_1004a', order: 'or_1004', product: 'pr_kano_03', sku: 'KF-ASEOBI-SET-7', qty: 1, unitPrice: 96000, currency: 'NGN', createdAt: now },
        { id: 'oi_1005a', order: 'or_1005', product: 'pr_nova_06', sku: 'NG-POWER-20K', qty: 1, unitPrice: 27500, currency: 'NGN', createdAt: now },
      ],
    },
    {
      name: 'coupons',
      keyField: 'code',
      docs: [
        { id: 'cp_dec25', code: 'DEC25', store: 'st_nova_main', kind: 'percent', value: 10, minSubtotal: 50000, active: true, expiresAt: '2026-12-31T23:59:59.000Z', createdAt: now },
        { id: 'cp_aseobi', code: 'ASEOBI15', store: 'st_kano_fabrics', kind: 'percent', value: 15, minSubtotal: 80000, active: true, expiresAt: '2027-01-31T23:59:59.000Z', createdAt: now },
        { id: 'cp_freeship', code: 'FREESHIP', store: 'st_nova_main', kind: 'shipping', value: 0, minSubtotal: 100000, active: true, expiresAt: '2027-03-31T23:59:59.000Z', createdAt: now },
      ],
    },
    {
      name: 'blog_posts',
      keyField: 'slug',
      docs: [
        { id: 'bp_launch', slug: 'storelink-beta-launch', title: 'Storelink beta is live: 0% commission storefronts for every merchant', excerpt: 'The platform account, AI workforce and themes are ready for the first cohort of stores.', status: 'published', author: 'Storelink Team', publishedAt: '2026-12-20T08:00:00.000Z', createdAt: now },
        { id: 'bp_agents', slug: 'ai-agents-that-sell', title: 'Meet the AI agents that answer, upsell and follow up', excerpt: 'How the 24/7 workforce handles chats, cart recovery and review requests.', status: 'published', author: 'Storelink Team', publishedAt: '2026-12-24T09:30:00.000Z', createdAt: now },
        { id: 'bp_theme', slug: 'choosing-your-first-theme', title: 'Choosing your first theme: aurora vs heritage vs warmth', excerpt: 'A merchant guide to picking a theme that converts for your category.', status: 'draft', author: 'Storelink Team', publishedAt: null, createdAt: now },
      ],
    },
    {
      name: 'content_pages',
      keyField: 'slug',
      docs: [
        { id: 'pg_shipping', slug: 'shipping-policy', title: 'Shipping Policy', body: 'Orders ship within 48h from Lagos or Kano hubs. Nationwide delivery in 2-5 working days.', updatedAt: now, createdAt: now },
        { id: 'pg_returns', slug: 'returns-policy', title: 'Returns Policy', body: 'Seven-day returns on unopened items. Fabrics cut to order are final sale.', updatedAt: now, createdAt: now },
        { id: 'pg_about_nova', slug: 'about-nova-gadgets', title: 'About Nova Gadgets', body: 'Nova Gadlets is a Lagos-based gadget retailer onboarding onto Storelink for 0% commission selling.', updatedAt: now, createdAt: now },
      ],
    },
    {
      name: 'newsletter_subscribers',
      keyField: 'email',
      docs: [
        { id: 'ns_0001', email: 'merchant.digest@example.ng', source: 'homepage', createdAt: now },
        { id: 'ns_0002', email: 'growth.desk@example.ng', source: 'blog', createdAt: now },
      ],
    },
    {
      name: 'app_settings',
      keyField: 'key',
      docs: [
        { id: 'as_storefront', key: 'storefront', value: { brand: 'Storelink', tagline: 'Sell online with 0% commission and a 24/7 AI workforce', defaultTheme: 'aurora', defaultCurrency: 'NGN', supportEmail: 'support@storelink.app' } , createdAt: now },
        { id: 'as_platform', key: 'platform', value: { name: 'BirrStore (Storelink) Beta', dataPlane: 'coslayer-direct', migration: 'ST-1 22 Rojab 1448 AH' }, createdAt: now },
      ],
    },
  ],
};
