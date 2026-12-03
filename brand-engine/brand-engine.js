(()=>{'use strict';
const OWNER_EMAIL='aradprogramming@gmail.com';
const cfg=window.ADLAND_SUPABASE||{};
const state={db:null,user:null,role:null,view:'overview',lang:'fa',assistantMessages:[],assistantBusy:false,permissionMember:null,data:{content:[],social:[],campaigns:[],analytics:[],products:[],assets:[],reports:[],team:[],permissions:[]},formType:null,formRecord:null,month:new Date().toISOString().slice(0,7)};
const $=(s,p=document)=>p.querySelector(s);
const $$=(s,p=document)=>[...p.querySelectorAll(s)];
const copy = {
  "fa": {
    "private": "\u067e\u0646\u0644 \u062e\u0635\u0648\u0635\u06cc",
    "setup_required": "\u0627\u062a\u0635\u0627\u0644 \u0627\u0648\u0644\u06cc\u0647 \u0644\u0627\u0632\u0645 \u0627\u0633\u062a",
    "setup_title": "اتصال امن Brand Engine در دسترس نیست.",
    "setup_body": "پیکربندی پروژه آماده است، اما بارگذاری کتابخانه یا اتصال به سرویس کامل نشده است. هیچ آمار ساختگی نمایش داده نمی‌شود.",
    "setup_path_label": "\u0631\u0627\u0647\u0646\u0645\u0627\u06cc \u0631\u0627\u0647\u200c\u0627\u0646\u062f\u0627\u0632\u06cc",
    "setup_hint": "اگر این پیام باقی ماند، فایل پیکربندی عمومی و بارگذاری کتابخانه Supabase را بررسی کن.",
    "auth_title": "\u06cc\u06a9 \u0627\u0633\u062a\u0648\u062f\u06cc\u0648. \u06cc\u06a9 \u0644\u0627\u06cc\u0647 \u0641\u0631\u0645\u0627\u0646\u062f\u0647\u06cc.",
    "auth_desc": "\u0641\u0636\u0627\u06cc \u06a9\u0627\u0631\u06cc \u062e\u0635\u0648\u0635\u06cc \u0628\u0631\u0627\u06cc \u0627\u0641\u0631\u0627\u062f\u06cc \u06a9\u0647 \u0628\u0647 AdLand Studio \u062f\u0633\u062a\u0631\u0633\u06cc \u062f\u0627\u0631\u0646\u062f.",
    "secure_signin": "\u0648\u0631\u0648\u062f \u0627\u0645\u0646",
    "welcome": "\u062e\u0648\u0634 \u0628\u0631\u06af\u0634\u062a\u06cc.",
    "magic_link_help": "\u0627\u06cc\u0645\u06cc\u0644 \u062f\u0639\u0648\u062a\u200c\u0634\u062f\u0647 \u0631\u0627 \u0648\u0627\u0631\u062f \u06a9\u0646 \u062a\u0627 \u0644\u06cc\u0646\u06a9 \u06cc\u06a9\u200c\u0628\u0627\u0631\u0645\u0635\u0631\u0641 \u0648\u0631\u0648\u062f \u0628\u0631\u0627\u06cc\u062a \u0627\u0631\u0633\u0627\u0644 \u0634\u0648\u062f.",
    "email_address": "\u0646\u0634\u0627\u0646\u06cc \u0627\u06cc\u0645\u06cc\u0644",
    "send_link": "\u0627\u0631\u0633\u0627\u0644 \u0644\u06cc\u0646\u06a9 \u0627\u0645\u0646",
    "access_note": "\u062f\u0633\u062a\u0631\u0633\u06cc \u0641\u0642\u0637 \u0628\u0627 \u062f\u0639\u0648\u062a \u0627\u0645\u06a9\u0627\u0646\u200c\u067e\u0630\u06cc\u0631 \u0627\u0633\u062a. \u0645\u0627\u0644\u06a9\u060c \u0627\u0639\u0636\u0627 \u0648 \u0646\u0642\u0634\u200c\u0647\u0627 \u0631\u0627 \u0645\u062f\u06cc\u0631\u06cc\u062a \u0645\u06cc\u200c\u06a9\u0646\u062f.",
    "access_restricted": "\u062f\u0633\u062a\u0631\u0633\u06cc \u0645\u062d\u062f\u0648\u062f \u0627\u0633\u062a",
    "not_authorized": "\u0627\u06cc\u0646 \u062d\u0633\u0627\u0628 \u0627\u062c\u0627\u0632\u0647 \u0648\u0631\u0648\u062f \u0646\u062f\u0627\u0631\u062f.",
    "ask_owner": "\u0627\u0632 \u0645\u0627\u0644\u06a9 AdLand \u0628\u062e\u0648\u0627\u0647 \u0627\u06cc\u0645\u06cc\u0644 \u062a\u0623\u06cc\u06cc\u062f\u0634\u062f\u0647\u200c\u0627\u062a \u0631\u0627 \u062f\u0639\u0648\u062a \u06a9\u0646\u062f.",
    "sign_out": "\u062e\u0631\u0648\u062c",
    "workspace": "\u0641\u0636\u0627\u06cc \u06a9\u0627\u0631\u06cc",
    "overview": "\u0646\u0645\u0627\u06cc \u06a9\u0644\u06cc",
    "content_calendar": "\u0645\u062d\u062a\u0648\u0627 \u0648 \u062a\u0642\u0648\u06cc\u0645",
    "social": "\u0634\u0628\u06a9\u0647\u200c\u0647\u0627\u06cc \u0627\u062c\u062a\u0645\u0627\u0639\u06cc",
    "campaigns": "\u06a9\u0645\u067e\u06cc\u0646\u200c\u0647\u0627",
    "analytics": "\u0622\u0645\u0627\u0631 \u0648 \u0628\u0627\u0632\u062f\u06cc\u062f",
    "products": "\u067e\u0631\u0648\u0698\u0647\u200c\u0647\u0627 \u0648 \u0645\u062d\u0635\u0648\u0644\u0627\u062a",
    "assets": "\u0622\u0631\u0634\u06cc\u0648 \u0631\u0633\u0645\u06cc \u0628\u0631\u0646\u062f",
    "reports": "\u06af\u0632\u0627\u0631\u0634 \u0631\u0634\u062f",
    "team": "\u0627\u0639\u0636\u0627 \u0648 \u062f\u0633\u062a\u0631\u0633\u06cc",
    "private_data_note": "\u0641\u0636\u0627\u06cc \u062e\u0635\u0648\u0635\u06cc \u00b7 \u0645\u062d\u0627\u0641\u0638\u062a\u200c\u0634\u062f\u0647 \u0628\u0627 \u0646\u0642\u0634",
    "overview_desc": "\u0646\u0645\u0627\u06cc\u06cc \u0634\u0641\u0627\u0641 \u0627\u0632 \u0641\u0639\u0627\u0644\u06cc\u062a \u0648\u0627\u0642\u0639\u06cc \u0628\u0631\u0646\u062f.",
    "metrics_disclaimer": "\u0622\u0645\u0627\u0631 \u0641\u0642\u0637 \u067e\u0633 \u0627\u0632 \u0648\u0631\u0648\u062f \u062f\u0627\u062f\u0647 \u06cc\u0627 \u0627\u062a\u0635\u0627\u0644 \u062a\u0623\u06cc\u06cc\u062f\u0634\u062f\u0647 \u0646\u0645\u0627\u06cc\u0634 \u062f\u0627\u062f\u0647 \u0645\u06cc\u200c\u0634\u0648\u062f.",
    "loading": "\u062f\u0631 \u062d\u0627\u0644 \u062f\u0631\u06cc\u0627\u0641\u062a \u062f\u0627\u062f\u0647\u200c\u0647\u0627\u06cc \u0645\u062c\u0627\u0632\u2026",
    "load_error": "\u062f\u0631\u06cc\u0627\u0641\u062a \u0627\u0637\u0644\u0627\u0639\u0627\u062a \u06a9\u0627\u0645\u0644 \u0646\u0634\u062f. \u062a\u0646\u0638\u06cc\u0645\u0627\u062a \u067e\u0627\u06cc\u06af\u0627\u0647 \u062f\u0627\u062f\u0647 \u0648 \u0645\u062c\u0648\u0632\u0647\u0627 \u0631\u0627 \u0628\u0631\u0631\u0633\u06cc \u06a9\u0646.",
    "no_data": "\u0647\u0646\u0648\u0632 \u062f\u0627\u062f\u0647\u200c\u0627\u06cc \u062b\u0628\u062a \u0646\u0634\u062f\u0647 \u0627\u0633\u062a. \u0627\u0648\u0644\u06cc\u0646 \u0645\u0648\u0631\u062f \u0631\u0627 \u0627\u0632 \u0647\u0645\u06cc\u0646 \u067e\u0646\u0644 \u0627\u0636\u0627\u0641\u0647 \u06a9\u0646.",
    "add": "\u0627\u0641\u0632\u0648\u062f\u0646",
    "edit": "\u0648\u06cc\u0631\u0627\u06cc\u0634",
    "delete": "\u062d\u0630\u0641",
    "save_changes": "\u0630\u062e\u06cc\u0631\u0647 \u062a\u063a\u06cc\u06cc\u0631\u0627\u062a",
    "cancel": "\u0627\u0646\u0635\u0631\u0627\u0641",
    "search": "\u062c\u0633\u062a\u200c\u0648\u062c\u0648\u2026",
    "record": "\u0631\u06a9\u0648\u0631\u062f",
    "status": "\u0648\u0636\u0639\u06cc\u062a",
    "actions": "\u0639\u0645\u0644\u06cc\u0627\u062a",
    "title": "\u0639\u0646\u0648\u0627\u0646",
    "platform": "\u067e\u0644\u062a\u0641\u0631\u0645",
    "date": "\u062a\u0627\u0631\u06cc\u062e",
    "source": "\u0645\u0646\u0628\u0639 \u062f\u0627\u062f\u0647",
    "manual": "\u0648\u0631\u0648\u062f \u062f\u0633\u062a\u06cc",
    "connected": "\u0627\u062a\u0635\u0627\u0644 \u062a\u0623\u06cc\u06cc\u062f\u0634\u062f\u0647",
    "draft": "\u067e\u06cc\u0634\u200c\u0646\u0648\u06cc\u0633",
    "scheduled": "\u0632\u0645\u0627\u0646\u200c\u0628\u0646\u062f\u06cc\u200c\u0634\u062f\u0647",
    "published": "\u0645\u0646\u062a\u0634\u0631\u0634\u062f\u0647",
    "archived": "\u0628\u0627\u06cc\u06af\u0627\u0646\u06cc",
    "active": "\u0641\u0639\u0627\u0644",
    "paused": "\u0645\u062a\u0648\u0642\u0641",
    "planned": "\u0628\u0631\u0646\u0627\u0645\u0647\u200c\u0631\u06cc\u0632\u06cc\u200c\u0634\u062f\u0647",
    "planning": "\u062f\u0631 \u0628\u0631\u0646\u0627\u0645\u0647",
    "in_development": "\u062f\u0631 \u062d\u0627\u0644 \u062a\u0648\u0633\u0639\u0647",
    "available": "\u062f\u0631 \u062f\u0633\u062a\u0631\u0633",
    "maintenance": "\u062f\u0631 \u062d\u0627\u0644 \u0646\u06af\u0647\u062f\u0627\u0631\u06cc",
    "inactive": "\u063a\u06cc\u0631\u0641\u0639\u0627\u0644",
    "completed": "\u062a\u06a9\u0645\u06cc\u0644\u200c\u0634\u062f\u0647",
    "cancelled": "\u0644\u063a\u0648\u0634\u062f\u0647",
    "needs_attention": "\u0646\u06cc\u0627\u0632\u0645\u0646\u062f \u0628\u0631\u0631\u0633\u06cc",
    "not_connected": "\u0645\u062a\u0635\u0644 \u0646\u06cc\u0633\u062a",
    "traffic_note": "\u062a\u0631\u0627\u0641\u06cc\u06a9 \u0633\u0627\u06cc\u062a \u062a\u0627 \u0632\u0645\u0627\u0646\u06cc \u06a9\u0647 \u0627\u0628\u0632\u0627\u0631 \u062a\u062d\u0644\u06cc\u0644 \u0648\u0627\u0642\u0639\u0627\u064b \u0645\u062a\u0635\u0644 \u0646\u0634\u062f\u0647 \u0628\u0627\u0634\u062f\u060c \u0641\u0642\u0637 \u0627\u0632 \u0637\u0631\u06cc\u0642 \u0648\u0631\u0648\u062f \u062f\u0633\u062a\u06cc \u0642\u0627\u0628\u0644 \u062b\u0628\u062a \u0627\u0633\u062a.",
    "social_note": "\u0648\u0636\u0639\u06cc\u062a \u0634\u0628\u06a9\u0647\u200c\u0647\u0627 \u062f\u0631 \u062d\u0627\u0644 \u062d\u0627\u0636\u0631 \u062f\u0633\u062a\u06cc \u0627\u0633\u062a. \u0646\u0634\u0627\u0646 \u00ab\u0645\u062a\u0635\u0644\u00bb \u0641\u0642\u0637 \u067e\u0633 \u0627\u0632 \u067e\u06cc\u0627\u062f\u0647\u200c\u0633\u0627\u0632\u06cc \u0648 \u062a\u0623\u06cc\u06cc\u062f API \u0645\u062c\u0627\u0632 \u062e\u0648\u0627\u0647\u062f \u0628\u0648\u062f.",
    "asset_note": "\u0641\u0627\u06cc\u0644\u200c\u0647\u0627 \u062f\u0631 \u0645\u062e\u0632\u0646 \u062e\u0635\u0648\u0635\u06cc \u0630\u062e\u06cc\u0631\u0647 \u0645\u06cc\u200c\u0634\u0648\u0646\u062f\u061b \u0644\u06cc\u0646\u06a9 \u0639\u0645\u0648\u0645\u06cc \u062f\u0627\u0626\u0645\u06cc \u0633\u0627\u062e\u062a\u0647 \u0646\u0645\u06cc\u200c\u0634\u0648\u062f.",
    "content_note": "\u0645\u062d\u062a\u0648\u0627\u06cc \u0645\u0646\u062a\u0634\u0631\u0634\u062f\u0647 \u067e\u0633 \u0627\u0632 \u0627\u062a\u0635\u0627\u0644 \u0628\u06a9\u200c\u0627\u0646\u062f \u062f\u0631 Journal \u0639\u0645\u0648\u0645\u06cc \u0646\u0645\u0627\u06cc\u0634 \u062f\u0627\u062f\u0647 \u0645\u06cc\u200c\u0634\u0648\u062f. \u067e\u06cc\u0634\u200c\u0646\u0648\u06cc\u0633\u200c\u0647\u0627 \u062e\u0635\u0648\u0635\u06cc \u0645\u06cc\u200c\u0645\u0627\u0646\u0646\u062f.",
    "import_products": "\u0647\u0645\u06af\u0627\u0645\u200c\u0633\u0627\u0632\u06cc \u0645\u062d\u0635\u0648\u0644\u0627\u062a \u0633\u0627\u06cc\u062a",
    "imported": "\u0645\u062d\u0635\u0648\u0644\u0627\u062a \u0633\u0627\u06cc\u062a \u0648\u0627\u0631\u062f \u0634\u062f\u0646\u062f.",
    "invite": "\u062f\u0639\u0648\u062a \u0639\u0636\u0648",
    "email": "\u0627\u06cc\u0645\u06cc\u0644",
    "role": "\u0646\u0642\u0634",
    "owner": "\u0645\u0627\u0644\u06a9",
    "admin": "\u0645\u062f\u06cc\u0631",
    "editor": "\u0648\u06cc\u0631\u0627\u06cc\u0634\u06af\u0631",
    "analyst": "\u062a\u062d\u0644\u06cc\u0644\u200c\u06af\u0631",
    "product_manager": "\u0645\u062f\u06cc\u0631 \u0645\u062d\u0635\u0648\u0644",
    "campaign_manager": "\u0645\u062f\u06cc\u0631 \u06a9\u0645\u067e\u06cc\u0646",
    "viewer": "\u0645\u0634\u0627\u0647\u062f\u0647\u200c\u06af\u0631",
    "invite_sent": "\u062f\u0639\u0648\u062a \u0627\u0631\u0633\u0627\u0644 \u0634\u062f \u0648 \u062f\u0633\u062a\u0631\u0633\u06cc \u062b\u0628\u062a \u0634\u062f.",
    "role_updated": "\u0646\u0642\u0634 \u0639\u0636\u0648 \u0628\u0647\u200c\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06cc \u0634\u062f.",
    "member_removed": "\u062f\u0633\u062a\u0631\u0633\u06cc \u0639\u0636\u0648 \u062d\u0630\u0641 \u0634\u062f.",
    "report_month": "\u0645\u0627\u0647 \u06af\u0632\u0627\u0631\u0634",
    "generate_report": "\u0633\u0627\u062e\u062a \u06af\u0632\u0627\u0631\u0634 \u0645\u0627\u0647\u0627\u0646\u0647",
    "download_report": "\u062f\u0631\u06cc\u0627\u0641\u062a \u06af\u0632\u0627\u0631\u0634",
    "no_analytics": "\u0628\u0631\u0627\u06cc \u0627\u06cc\u0646 \u0645\u0627\u0647 \u0647\u0646\u0648\u0632 \u062f\u0627\u062f\u0647 \u062a\u062d\u0644\u06cc\u0644\u06cc \u062b\u0628\u062a \u0646\u0634\u062f\u0647\u061b \u0627\u0639\u062f\u0627\u062f \u0628\u0627\u0632\u062f\u06cc\u062f \u0639\u0645\u062f\u0627\u064b \u062e\u0627\u0644\u06cc \u0645\u06cc\u200c\u0645\u0627\u0646\u0646\u062f.",
    "sessions": "\u0646\u0634\u0633\u062a\u200c\u0647\u0627",
    "visitors": "\u0628\u0627\u0632\u062f\u06cc\u062f\u06a9\u0646\u0646\u062f\u06af\u0627\u0646",
    "pageviews": "\u0628\u0627\u0632\u062f\u06cc\u062f \u0635\u0641\u062d\u0647",
    "page_views": "\u0628\u0627\u0632\u062f\u06cc\u062f \u0635\u0641\u062d\u0647",
    "conversions": "\u062a\u0628\u062f\u06cc\u0644\u200c\u0647\u0627",
    "active_campaigns": "\u06a9\u0645\u067e\u06cc\u0646\u200c\u0647\u0627\u06cc \u0641\u0639\u0627\u0644",
    "scheduled_posts": "\u0645\u062d\u062a\u0648\u0627\u06cc \u0632\u0645\u0627\u0646\u200c\u0628\u0646\u062f\u06cc\u200c\u0634\u062f\u0647",
    "published_posts": "\u0645\u062d\u062a\u0648\u0627\u06cc \u0645\u0646\u062a\u0634\u0631\u0634\u062f\u0647",
    "products_count": "\u0645\u062d\u0635\u0648\u0644\u0627\u062a \u062b\u0628\u062a\u200c\u0634\u062f\u0647",
    "followers": "\u062f\u0646\u0628\u0627\u0644\u200c\u06a9\u0646\u0646\u062f\u06af\u0627\u0646",
    "spend": "\u0647\u0632\u06cc\u0646\u0647",
    "reach": "\u062f\u0633\u062a\u0631\u0633\u06cc",
    "impressions": "\u0646\u0645\u0627\u06cc\u0634",
    "clicks": "\u06a9\u0644\u06cc\u06a9",
    "nothing": "\u2014",
    "saved": "\u0630\u062e\u06cc\u0631\u0647 \u0634\u062f.",
    "deleted": "\u062d\u0630\u0641 \u0634\u062f.",
    "confirm_delete": "\u0627\u06cc\u0646 \u0645\u0648\u0631\u062f \u062d\u0630\u0641 \u0634\u0648\u062f\u061f",
    "invalid_email": "\u0627\u06cc\u0645\u06cc\u0644 \u0645\u0639\u062a\u0628\u0631 \u0648\u0627\u0631\u062f \u06a9\u0646.",
    "backend_required": "\u0627\u062a\u0635\u0627\u0644 \u0628\u06a9\u200c\u0627\u0646\u062f \u06a9\u0627\u0645\u0644 \u0646\u06cc\u0633\u062a\u061b \u0635\u0641\u062d\u0647 \u0641\u0642\u0637 \u067e\u0633 \u0627\u0632 \u0631\u0627\u0647\u200c\u0627\u0646\u062f\u0627\u0632\u06cc \u0627\u0645\u0646 \u0642\u0627\u0628\u0644 \u0627\u0633\u062a\u0641\u0627\u062f\u0647 \u0627\u0633\u062a.",
    "asset_upload": "\u0627\u0641\u0632\u0648\u062f\u0646 \u0641\u0627\u06cc\u0644 \u0631\u0633\u0645\u06cc",
    "file": "\u0627\u0646\u062a\u062e\u0627\u0628 \u0641\u0627\u06cc\u0644",
    "category": "\u062f\u0633\u062a\u0647\u200c\u0628\u0646\u062f\u06cc",
    "usage_notes": "\u062a\u0648\u0636\u06cc\u062d\u0627\u062a \u06a9\u0627\u0631\u0628\u0631\u062f",
    "content_type": "\u0646\u0648\u0639 \u0645\u062d\u062a\u0648\u0627",
    "article": "\u0645\u0642\u0627\u0644\u0647",
    "social_post": "\u067e\u0633\u062a \u0634\u0628\u06a9\u0647 \u0627\u062c\u062a\u0645\u0627\u0639\u06cc",
    "press_release": "\u0627\u0637\u0644\u0627\u0639\u06cc\u0647",
    "title_fa": "\u0639\u0646\u0648\u0627\u0646 \u0641\u0627\u0631\u0633\u06cc",
    "title_en": "\u0639\u0646\u0648\u0627\u0646 \u0627\u0646\u06af\u0644\u06cc\u0633\u06cc",
    "slug": "\u0634\u0646\u0627\u0633\u0647 \u0627\u0646\u06af\u0644\u06cc\u0633\u06cc (slug)",
    "excerpt_fa": "\u062e\u0644\u0627\u0635\u0647 \u0641\u0627\u0631\u0633\u06cc",
    "excerpt_en": "\u062e\u0644\u0627\u0635\u0647 \u0627\u0646\u06af\u0644\u06cc\u0633\u06cc",
    "body_fa": "\u0645\u062a\u0646 \u0641\u0627\u0631\u0633\u06cc",
    "body_en": "\u0645\u062a\u0646 \u0627\u0646\u06af\u0644\u06cc\u0633\u06cc",
    "tags": "\u0628\u0631\u0686\u0633\u0628\u200c\u0647\u0627 \u0628\u0627 \u0648\u06cc\u0631\u06af\u0648\u0644 \u062c\u062f\u0627 \u0634\u0648\u0646\u062f",
    "publish_at": "\u0632\u0645\u0627\u0646 \u0627\u0646\u062a\u0634\u0627\u0631",
    "handle": "\u0646\u0627\u0645 \u06a9\u0627\u0631\u0628\u0631\u06cc / \u0634\u0646\u0627\u0633\u0647",
    "url": "\u0644\u06cc\u0646\u06a9",
    "budget": "\u0628\u0648\u062f\u062c\u0647",
    "currency": "\u0648\u0627\u062d\u062f \u067e\u0648\u0644",
    "objective": "\u0647\u062f\u0641 \u06a9\u0645\u067e\u06cc\u0646",
    "start_date": "\u062a\u0627\u0631\u06cc\u062e \u0634\u0631\u0648\u0639",
    "end_date": "\u062a\u0627\u0631\u06cc\u062e \u067e\u0627\u06cc\u0627\u0646",
    "spend_field": "\u0647\u0632\u06cc\u0646\u0647 \u0645\u0635\u0631\u0641\u200c\u0634\u062f\u0647",
    "reach_field": "\u062f\u0633\u062a\u0631\u0633\u06cc",
    "impressions_field": "\u062a\u0639\u062f\u0627\u062f \u0646\u0645\u0627\u06cc\u0634",
    "clicks_field": "\u062a\u0639\u062f\u0627\u062f \u06a9\u0644\u06cc\u06a9",
    "conversions_field": "\u062a\u0628\u062f\u06cc\u0644\u200c\u0647\u0627",
    "period_start": "\u0634\u0631\u0648\u0639 \u0628\u0627\u0632\u0647",
    "period_end": "\u067e\u0627\u06cc\u0627\u0646 \u0628\u0627\u0632\u0647",
    "bounce_rate": "\u0646\u0631\u062e \u067e\u0631\u0634 (%)",
    "product_type": "\u0646\u0648\u0639 \u0645\u062d\u0635\u0648\u0644",
    "version": "\u0646\u0633\u062e\u0647",
    "notes": "\u06cc\u0627\u062f\u062f\u0627\u0634\u062a\u200c\u0647\u0627",
    "file_name": "\u0646\u0627\u0645 \u0641\u0627\u06cc\u0644",
    "member_email": "\u0627\u06cc\u0645\u06cc\u0644 \u0639\u0636\u0648",
    "sending": "\u062f\u0631 \u062d\u0627\u0644 \u0627\u0631\u0633\u0627\u0644\u2026",
    "please_configure": "\u0627\u0628\u062a\u062f\u0627 \u0631\u0627\u0647\u0646\u0645\u0627\u06cc \u0627\u062a\u0635\u0627\u0644 \u0628\u06a9\u200c\u0627\u0646\u062f \u0631\u0627 \u06a9\u0627\u0645\u0644 \u06a9\u0646.",
    "report_saved": "\u06af\u0632\u0627\u0631\u0634 \u0645\u0627\u0647\u0627\u0646\u0647 \u0630\u062e\u06cc\u0631\u0647 \u0634\u062f.",
    "monthly_summary": "\u062e\u0644\u0627\u0635\u0647 \u0645\u0627\u0647\u0627\u0646\u0647",
    "content_total": "\u062a\u0639\u062f\u0627\u062f \u0645\u062d\u062a\u0648\u0627",
    "campaign_total": "\u062a\u0639\u062f\u0627\u062f \u06a9\u0645\u067e\u06cc\u0646",
    "analytics_source": "\u0645\u0646\u0628\u0639 \u0622\u0645\u0627\u0631",
    "api_future": "\u0627\u062a\u0635\u0627\u0644 API \u062f\u0631 \u0645\u0631\u062d\u0644\u0647 \u0628\u0639\u062f\u06cc \u0627\u0646\u062c\u0627\u0645 \u0645\u06cc\u200c\u0634\u0648\u062f\u061b \u0648\u0636\u0639\u06cc\u062a \u0641\u0639\u0644\u06cc \u0628\u0627 \u0648\u0631\u0648\u062f \u062f\u0633\u062a\u06cc \u0645\u062f\u06cc\u0631\u06cc\u062a \u0645\u06cc\u200c\u0634\u0648\u062f."
  },
  "en": {
    "private": "PRIVATE CONSOLE",
    "setup_required": "INITIAL CONNECTION REQUIRED",
    "setup_title": "Brand Engine could not load its secure connection.",
    "setup_body": "The AdLand backend is provisioned, but the Supabase client or network connection may be unavailable. No sample metrics or fake activity are shown.",
    "setup_path_label": "Setup guide",
    "setup_hint": "The dedicated AdLand Supabase project is provisioned. If this notice persists, verify the public config, Supabase client CDN availability, and the setup guide.",
    "auth_title": "One studio. One command layer.",
    "auth_desc": "A private workspace for the people entrusted with AdLand Studio.",
    "secure_signin": "SECURE SIGN IN",
    "welcome": "Welcome back.",
    "magic_link_help": "Enter an invited email address. We will send a one-time sign-in link.",
    "email_address": "Email address",
    "send_link": "Send secure link",
    "access_note": "Access is invitation-only. The owner controls membership and roles.",
    "access_restricted": "ACCESS RESTRICTED",
    "not_authorized": "This account has not been granted access.",
    "ask_owner": "Ask the AdLand owner to invite your verified email address.",
    "sign_out": "Sign out",
    "workspace": "WORKSPACE",
    "overview": "Overview",
    "content_calendar": "Content & calendar",
    "social": "Social presence",
    "campaigns": "Campaigns",
    "analytics": "Traffic & analytics",
    "products": "Projects & products",
    "assets": "Official asset vault",
    "reports": "Growth reports",
    "team": "People & access",
    "private_data_note": "Private workspace \u00b7 role protected",
    "overview_desc": "A clear view of the brand's actual activity.",
    "metrics_disclaimer": "Numbers are shown only when entered or connected and verified.",
    "loading": "Loading permitted data\u2026",
    "load_error": "Could not load all data. Check database setup and permissions.",
    "no_data": "No records yet. Add the first item from this workspace.",
    "add": "Add new",
    "edit": "Edit",
    "delete": "Delete",
    "save_changes": "Save changes",
    "cancel": "Cancel",
    "search": "Search\u2026",
    "record": "Record",
    "status": "Status",
    "actions": "Actions",
    "title": "Title",
    "platform": "Platform",
    "date": "Date",
    "source": "Data source",
    "manual": "Manual entry",
    "connected": "Verified connection",
    "draft": "Draft",
    "scheduled": "Scheduled",
    "published": "Published",
    "archived": "Archived",
    "active": "Active",
    "paused": "Paused",
    "planned": "Planned",
    "planning": "Planning",
    "in_development": "In development",
    "available": "Available",
    "maintenance": "Maintenance",
    "inactive": "Inactive",
    "completed": "Completed",
    "cancelled": "Cancelled",
    "needs_attention": "Needs attention",
    "not_connected": "Not connected",
    "traffic_note": "Website traffic remains manual until an analytics provider is actually connected and verified.",
    "social_note": "Social channel status is manually maintained today. 'Connected' should only be used after a real API integration is implemented and verified.",
    "asset_note": "Files are stored in a private bucket. No permanent public links are created.",
    "content_note": "Published content appears in the public Journal after backend setup. Drafts remain private.",
    "import_products": "Sync website products",
    "imported": "Website products imported.",
    "invite": "Invite member",
    "email": "Email",
    "role": "Role",
    "owner": "Owner",
    "admin": "Admin",
    "editor": "Editor",
    "analyst": "Analyst",
    "product_manager": "Product manager",
    "campaign_manager": "Campaign manager",
    "viewer": "Viewer",
    "invite_sent": "Invitation sent and access recorded.",
    "role_updated": "Member role updated.",
    "member_removed": "Member access removed.",
    "report_month": "Report month",
    "generate_report": "Generate monthly report",
    "download_report": "Download report",
    "no_analytics": "No analytics have been entered for this month; traffic figures are intentionally blank.",
    "sessions": "Sessions",
    "visitors": "Visitors",
    "pageviews": "Page views",
    "page_views": "Page views",
    "conversions": "Conversions",
    "active_campaigns": "Active campaigns",
    "scheduled_posts": "Scheduled content",
    "published_posts": "Published content",
    "products_count": "Registered products",
    "followers": "Followers",
    "spend": "Spend",
    "reach": "Reach",
    "impressions": "Impressions",
    "clicks": "Clicks",
    "nothing": "\u2014",
    "saved": "Saved.",
    "deleted": "Deleted.",
    "confirm_delete": "Delete this record?",
    "invalid_email": "Enter a valid email address.",
    "backend_required": "Backend setup is incomplete. This console is available only after secure setup.",
    "asset_upload": "Add official asset",
    "file": "Choose file",
    "category": "Category",
    "usage_notes": "Usage notes",
    "content_type": "Content type",
    "article": "Article",
    "social_post": "Social post",
    "press_release": "Press release",
    "title_fa": "Persian title",
    "title_en": "English title",
    "slug": "English slug",
    "excerpt_fa": "Persian excerpt",
    "excerpt_en": "English excerpt",
    "body_fa": "Persian body",
    "body_en": "English body",
    "tags": "Tags separated by commas",
    "publish_at": "Publish date",
    "handle": "Handle / account ID",
    "url": "Link",
    "budget": "Budget",
    "currency": "Currency",
    "objective": "Campaign objective",
    "start_date": "Start date",
    "end_date": "End date",
    "spend_field": "Spend",
    "reach_field": "Reach",
    "impressions_field": "Impressions",
    "clicks_field": "Clicks",
    "conversions_field": "Conversions",
    "period_start": "Period starts",
    "period_end": "Period ends",
    "bounce_rate": "Bounce rate (%)",
    "product_type": "Product type",
    "version": "Version",
    "notes": "Notes",
    "file_name": "File name",
    "member_email": "Member email",
    "sending": "Sending\u2026",
    "please_configure": "Complete the backend setup guide first.",
    "report_saved": "Monthly report saved.",
    "monthly_summary": "Monthly summary",
    "content_total": "Content items",
    "campaign_total": "Campaigns",
    "analytics_source": "Analytics source",
    "api_future": "API integrations will be added in a later phase; current status is maintained manually."
  }
};
copy.fa.ai_title='AdLand Intelligence';copy.en.ai_title='AdLand Intelligence';copy.fa.ai_desc='\u062f\u0633\u062a\u06cc\u0627\u0631 \u0627\u062e\u062a\u0635\u0627\u0635\u06cc \u0634\u0645\u0627 \u0628\u0631\u0627\u06cc \u0645\u062f\u06cc\u0631\u06cc\u062a \u0648 \u0628\u0647\u0628\u0648\u062f \u0627\u06a9\u0648\u0633\u06cc\u0633\u062a\u0645 AdLand.';copy.en.ai_desc='Your private chat assistant for managing and improving the AdLand ecosystem.';
copy.fa.approve_action='\u062a\u0623\u06cc\u06cc\u062f';copy.en.approve_action='Approve';copy.fa.publish_action='\u0627\u0646\u062a\u0634\u0627\u0631 \u0641\u0648\u0631\u06cc';copy.en.publish_action='Publish now';copy.fa.approval_saved='\u0645\u062d\u062a\u0648\u0627 \u062a\u0623\u06cc\u06cc\u062f \u0634\u062f.';copy.en.approval_saved='Content approved.';copy.fa.publication_saved='\u0645\u062d\u062a\u0648\u0627 \u0645\u0646\u062a\u0634\u0631 \u0634\u062f.';copy.en.publication_saved='Content published.';copy.fa.approved='\u062a\u0623\u06cc\u06cc\u062f\u0634\u062f\u0647';copy.en.approved='Approved';
const tr=(key)=>copy[state.lang][key]??key;
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),3600);}
function setLanguage(lang){state.lang=lang;document.documentElement.lang=lang;document.documentElement.dir=lang==='fa'?'rtl':'ltr';$('#languageToggle').textContent=lang==='fa'?'EN':'فا';$$('[data-i18n]').forEach(el=>{const key=el.dataset.i18n;if(copy[lang][key])el.textContent=copy[lang][key];});if(state.user)renderView();}
function showOnly(id){['setupNotice','authView','accessDenied','engineApp'].forEach(x=>$('#'+x).hidden=x!==id);}
function roleLabel(role){return tr(role||'viewer');}
const capabilities={
 owner:['content','social','campaigns','analytics','products','assets','reports','team'],
 admin:['content','social','campaigns','analytics','products','assets','reports'],
 editor:['content','assets'],
 analyst:['analytics','reports'],
 product_manager:['products'],
 campaign_manager:['campaigns','social'],
 viewer:[]
};
const MODULES=['content','social','campaigns','analytics','products','assets','reports'];
function modulePermission(module,action){
 if(state.role==='owner')return true;
 const row=(state.data.permissions||[]).find(x=>x.module===module);
 if(row)return Boolean(row['can_'+action]);
 const defaults=(capabilities[state.role]||[]).includes(module);
 return action==='view'||action==='manage' ? defaults : false;
}
function canView(module){return modulePermission(module,'view')||modulePermission(module,'manage');}
function canManage(view){return modulePermission(view,'manage');}
function canApprove(view){return modulePermission(view,'approve');}
function canPublish(view){return modulePermission(view,'publish');}
const schema={
content:{table:'brand_content',title:'content_calendar',columns:['title','status','publish_at','content_type'],fields:[
 ['content_type','select','content_type',true,[['article','article'],['social_post','social_post'],['press_release','press_release']]],
 ['title_fa','text','title_fa',false],['title_en','text','title_en',true],['slug','text','slug',false],
 ['category','text','category',false],['excerpt_fa','textarea','excerpt_fa',false],['excerpt_en','textarea','excerpt_en',false],
 ['body_fa','textarea','body_fa',false],['body_en','textarea','body_en',false],
 ['status','select','status',true,[['draft','draft'],['in_review','in_review'],['approved','approved'],['scheduled','scheduled'],['published','published'],['archived','archived']]],
 ['publish_at','datetime-local','publish_at',false],['tags','text','tags',false]
 ]},
social:{table:'brand_social_channels',title:'social',columns:['platform','handle','status','follower_count'],fields:[
 ['platform','text','platform',true],['handle','text','handle',false],['url','url','url',false],
 ['status','select','status',true,[['not_connected','not_connected'],['active','active'],['paused','paused'],['needs_attention','needs_attention']]],
 ['follower_count','number','followers',false],['notes','textarea','notes',false]
 ]},
campaigns:{table:'brand_campaigns',title:'campaigns',columns:['name','platform','status','budget','spend'],fields:[
 ['name','text','title',true],['platform','text','platform',false],['objective','text','objective',false],
 ['budget','number','budget',false],['currency','text','currency',false],['spend','number','spend_field',false],
 ['reach','number','reach_field',false],['impressions','number','impressions_field',false],['clicks','number','clicks_field',false],['conversions','number','conversions_field',false],
 ['start_date','date','start_date',false],['end_date','date','end_date',false],
 ['status','select','status',true,[['draft','draft'],['planned','planned'],['active','active'],['paused','paused'],['completed','completed'],['cancelled','cancelled']]],
 ['notes','textarea','notes',false]
 ]},
analytics:{table:'brand_analytics_snapshots',title:'analytics',columns:['period_start','period_end','sessions','visitors','page_views','source'],fields:[
 ['period_start','date','period_start',true],['period_end','date','period_end',true],
 ['sessions','number','sessions',false],['visitors','number','visitors',false],['page_views','number','pageviews',false],['conversions','number','conversions',false],
 ['bounce_rate','number','bounce_rate',false],['source','select','source',true,[['manual','manual'],['ga4_import','analytics_source'],['plausible_import','analytics_source'],['matomo_import','analytics_source']]],
 ['notes','textarea','notes',false]
 ]},
products:{table:'brand_products',title:'products',columns:['name','product_type','version','status'],fields:[
 ['name','text','title',true],['slug','text','slug',true],['product_type','text','product_type',false],
 ['platform','text','platform',false],['version','text','version',false],
 ['status','select','status',true,[['planning','planned'],['in_development','planned'],['available','active'],['maintenance','needs_attention'],['archived','archived']]],
 ['url','url','url',false],['notes','textarea','notes',false]
 ]}
};
function inputField(field,row){
 const [key,type,label,required,opts]=field;
 const value=key==='tags'&&Array.isArray(row?.[key])?row[key].join(', '):row?.[key]??'';
 const full=type==='textarea'||['body_fa','body_en'].includes(key);
 let control='';
 if(type==='select'){
  control='<select name="'+key+'" '+(required?'required':'')+'>'+opts.map(([v,l])=>'<option value="'+v+'" '+(String(value)===v?'selected':'')+'>'+escapeHtml(tr(l))+'</option>').join('')+'</select>';
 }else if(type==='textarea'){
  control='<textarea name="'+key+'" '+(required?'required':'')+'>'+escapeHtml(value)+'</textarea>';
 }else{
  let shown=value;
  if(type==='datetime-local'&&value){const d=new Date(value);if(!Number.isNaN(d.getTime()))shown=d.toISOString().slice(0,16);}
  control='<input type="'+type+'" name="'+key+'" value="'+escapeHtml(shown)+'" '+(required?'required':'')+' '+(type==='number'?'min="0" step="any"':'')+'>';
 }
 return '<div class="be-field '+(full?'full':'')+'"><label>'+escapeHtml(tr(label))+(required?' *':'')+'</label>'+control+'</div>';
}
function showForm(type,row=null){
 state.formType=type;state.formRecord=row;
 const config=schema[type];
 $('#dialogTitle').textContent=(row?tr('edit')+' · ':'')+tr(config?.title||type);
 $('#dialogEyebrow').textContent='ADLAND / '+type.toUpperCase();
 $('#dialogFields').innerHTML=config.fields.map(field=>inputField(field,row)).join('');
 $('#recordDialog').showModal();
}
function showAssetForm(){
 state.formType='asset';state.formRecord=null;
 $('#dialogTitle').textContent=tr('asset_upload');$('#dialogEyebrow').textContent='ADLAND / ASSET VAULT';
 $('#dialogFields').innerHTML=[
 '<div class="be-field full"><label>'+tr('file')+' *</label><input type="file" name="file" required></div>',
 '<div class="be-field"><label>'+tr('category')+'</label><select name="category"><option value="logo">Logo</option><option value="brand_guideline">Brand guideline</option><option value="campaign">Campaign</option><option value="product">Product</option><option value="document">Document</option><option value="other">Other</option></select></div>',
 '<div class="be-field"><label>'+tr('file_name')+'</label><input name="display_name" maxlength="160"></div>',
 '<div class="be-field full"><label>'+tr('usage_notes')+'</label><textarea name="usage_notes"></textarea></div>',
 '<p class="be-field-hint full">'+tr('asset_note')+'</p>'
 ].join('');
 $('#recordDialog').showModal();
}
function labelStatus(value){return tr(value)||String(value||tr('nothing'));}
function nice(value){if(value===null||value===undefined||value==='')return tr('nothing');if(typeof value==='number')return new Intl.NumberFormat(state.lang==='fa'?'fa-IR':'en-US',{maximumFractionDigits:2}).format(value);return String(value);}
function rowTitle(row,view){return row.title_fa||row.title_en||row.name||row.platform||row.handle||row.file_name||row.email||row.slug||row.id;}
function renderRows(view,rows){
 const config=schema[view];if(!rows.length)return '<div class="be-empty"><span>◇</span>'+tr('no_data')+'</div>';
 const headers=config.columns.map(k=>'<th>'+escapeHtml(tr(k==='name'?'title':k==='status'?'status':k==='publish_at'?'date':k==='source'?'source':k==='follower_count'?'followers':k==='page_views'?'pageviews':k))+'</th>').join('');
 const body=rows.map(row=>{
  const cols=config.columns.map(k=>{
   let v=row[k];
   if(k==='title')v=rowTitle(row,view);
   if(k==='status')return '<td><span class="be-status" data-status="'+escapeHtml(v||'')+'">'+escapeHtml(labelStatus(v))+'</span></td>';
   if(k==='publish_at'||k==='period_start'||k==='period_end'||k==='start_date'||k==='end_date'){v=v?new Date(v).toLocaleDateString(state.lang==='fa'?'fa-IR':'en-US'):'—';}
   return '<td>'+escapeHtml(nice(v))+'</td>';
  }).join('');
   const manager=canManage(view);
   const approveAction=view==='content'&&canApprove(view)&&['draft','in_review','scheduled'].includes(row.status)?'<button type="button" data-transition="approve" data-id="'+escapeHtml(row.id)+'">'+tr('approve_action')+'</button>':'';
   const publishAction=view==='content'&&canPublish(view)&&row.status==='approved'&&(!row.publish_at||new Date(row.publish_at).getTime()<=Date.now())?'<button type="button" data-transition="publish" data-id="'+escapeHtml(row.id)+'">'+tr('publish_action')+'</button>':'';
   const actions=(manager||approveAction||publishAction)?'<td><div class="be-row-actions">'+(manager?'<button type="button" data-edit="'+escapeHtml(row.id)+'">'+tr('edit')+'</button><button type="button" data-delete="'+escapeHtml(row.id)+'">'+tr('delete')+'</button>':'')+approveAction+publishAction+'</div></td>':'';
   return '<tr>'+cols+actions+'</tr>';
  }).join('');
  const hasActions=canManage(view)||(view==='content'&&(canApprove(view)||canPublish(view)));
  return '<div class="be-table-wrap"><table class="be-table"><thead><tr>'+headers+(hasActions?'<th>'+tr('actions')+'</th>':'')+'</tr></thead><tbody>'+body+'</tbody></table></div>';
}
function panelHeader(title,desc,action=''){
 return '<div class="be-toolbar"><div><h2>'+escapeHtml(tr(title))+'</h2><p>'+escapeHtml(tr(desc))+'</p></div><div>'+action+'</div></div>';
}
function addButton(view){return canManage(view)?'<button class="be-btn-small" type="button" data-add="'+view+'">＋ '+tr('add')+'</button>':'';}
function renderCrud(view){
 const extra=view==='products'&&canManage('products')?'<button class="be-btn-small" type="button" id="importProducts">'+tr('import_products')+'</button>':'';
 const note=view==='content'?'content_note':view==='social'?'social_note':view==='analytics'?'traffic_note':view==='assets'?'asset_note':'api_future';
 const action=view==='assets'?(canManage(view)?'<button class="be-btn-small" type="button" data-add="asset">＋ '+tr('asset_upload')+'</button>':''):addButton(view)+extra;
 const rows=state.data[view]||[];
 const description=view==='content'?'content_note':view==='social'?'social_note':view==='analytics'?'traffic_note':view==='assets'?'asset_note':'api_future';
 $('#viewPanel').innerHTML='<section class="be-card">'+panelHeader(schema[view].title,description,action)+'<div class="be-source-note">'+tr('manual')+'</div><div style="height:14px"></div>'+renderRows(view,rows)+'</section>';
}
function renderOverview(){
 const posts=state.data.content||[],campaigns=state.data.campaigns||[],analytics=state.data.analytics||[],products=state.data.products||[];
 const published=posts.filter(x=>x.status==='published').length,scheduled=posts.filter(x=>x.status==='scheduled').length,active=campaigns.filter(x=>x.status==='active').length;
 const sessions=analytics.length?analytics.reduce((a,x)=>a+Number(x.sessions||0),0):null;
 const cards=[
  ['published_posts',published],['scheduled_posts',scheduled],['active_campaigns',active],['products_count',products.length]
 ];
 const metrics='<div class="be-metric-grid">'+cards.map(([name,value])=>'<article class="be-metric"><small>'+tr(name)+'</small><strong>'+nice(value)+'</strong><em>'+tr('manual')+'</em></article>').join('')+'</div>';
 const recent=posts.slice().sort((a,b)=>new Date(b.updated_at||b.created_at)-new Date(a.updated_at||a.created_at)).slice(0,5);
 const events=recent.length?renderRows('content',recent):'<div class="be-empty"><span>◇</span>'+tr('no_data')+'</div>';
 const chart=analytics.length?'<div class="be-chart">'+analytics.slice().sort((a,b)=>new Date(a.period_start)-new Date(b.period_start)).slice(-8).map(x=>{const vals=analytics.map(z=>Number(z.page_views||0)),max=Math.max(1,...vals);return '<div class="be-chart-col"><i style="height:'+Math.max(3,Number(x.page_views||0)/max*100)+'%"></i><span>'+escapeHtml(new Date(x.period_start).toLocaleDateString(state.lang==='fa'?'fa-IR':'en-US',{month:'short'}))+'</span></div>';}).join('')+'</div>':'<div class="be-empty"><span>⌁</span>'+tr('no_analytics')+'</div>';
 $('#viewPanel').innerHTML=metrics+
 '<div class="be-split"><section class="be-card"><div class="be-card-head"><div><h2>'+tr('monthly_summary')+'</h2><p>'+tr('traffic_note')+'</p></div><span class="be-source-note">'+tr('manual')+'</span></div><div class="be-report-lines"><div class="be-report-line"><span>'+tr('sessions')+'</span><b>'+nice(sessions)+'</b></div><div class="be-report-line"><span>'+tr('content_total')+'</span><b>'+nice(posts.length)+'</b></div><div class="be-report-line"><span>'+tr('campaign_total')+'</span><b>'+nice(campaigns.length)+'</b></div></div></section><section class="be-card"><div class="be-card-head"><div><h2>'+tr('analytics')+'</h2><p>'+tr('source')+': '+tr('manual')+'</p></div></div>'+chart+'</section></div>'+
 '<section class="be-card"><div class="be-card-head"><div><h2>'+tr('content_calendar')+'</h2><p>'+tr('content_note')+'</p></div><button class="be-btn-small" type="button" data-view="content">'+tr('content_calendar')+' ↗</button></div>'+events+'</section>';
}
function renderAnalytics(){
 const rows=state.data.analytics||[];
 const chart=rows.length?'<div class="be-chart">'+rows.slice().sort((a,b)=>new Date(a.period_start)-new Date(b.period_start)).slice(-12).map(x=>{const vals=rows.map(z=>Number(z.page_views||0)),max=Math.max(1,...vals);return '<div class="be-chart-col"><i style="height:'+Math.max(3,Number(x.page_views||0)/max*100)+'%"></i><span>'+escapeHtml(new Date(x.period_start).toLocaleDateString(state.lang==='fa'?'fa-IR':'en-US',{month:'short',day:'numeric'}))+'</span></div>';}).join('')+'</div>':'<div class="be-empty"><span>⌁</span>'+tr('no_analytics')+'</div>';
 $('#viewPanel').innerHTML='<section class="be-card">'+panelHeader('analytics','traffic_note',addButton('analytics'))+'<div class="be-integration-note">'+tr('traffic_note')+' '+tr('api_future')+'</div><div style="height:16px"></div>'+chart+'<div style="height:18px"></div>'+renderRows('analytics',rows)+'</section>';
}
function renderAssets(){
 const rows=state.data.assets||[];
 const body=rows.length?'<div class="be-table-wrap"><table class="be-table"><thead><tr><th>'+tr('file_name')+'</th><th>'+tr('category')+'</th><th>'+tr('date')+'</th><th>'+tr('actions')+'</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+escapeHtml(r.display_name||r.file_name)+'</td><td>'+escapeHtml(r.category||'—')+'</td><td>'+escapeHtml(new Date(r.created_at).toLocaleDateString())+'</td><td><div class="be-row-actions"><button type="button" data-open-asset="'+escapeHtml(r.id)+'">Open</button>'+(canManage('assets')?'<button type="button" data-delete-asset="'+escapeHtml(r.id)+'">'+tr('delete')+'</button>':'')+'</div></td></tr>').join('')+'</tbody></table></div>':'<div class="be-empty"><span>◇</span>'+tr('no_data')+'</div>';
 $('#viewPanel').innerHTML='<section class="be-card">'+panelHeader('assets','asset_note',canManage('assets')?'<button class="be-btn-small" type="button" data-add="asset">＋ '+tr('asset_upload')+'</button>':'')+'<div class="be-integration-note">'+tr('asset_note')+'</div><div style="height:15px"></div>'+body+'</section>';
}
function makeReport(){
 const [year,month]=state.month.split('-').map(Number);
 const start=new Date(Date.UTC(year,month-1,1)),end=new Date(Date.UTC(year,month,1));
 const selected=(state.data.analytics||[]).filter(x=>{const d=new Date(x.period_start+'T00:00:00Z');return d>=start&&d<end;});
 const campaigns=(state.data.campaigns||[]).filter(x=>{const d=x.start_date?new Date(x.start_date+'T00:00:00Z'):null;return !d||(d>=start&&d<end);});
 const content=(state.data.content||[]).filter(x=>{const d=x.publish_at?new Date(x.publish_at):new Date(x.created_at);return d>=start&&d<end;});
 const sum=key=>selected.length?selected.reduce((a,x)=>a+Number(x[key]||0),0):null;
 return {month_start:start.toISOString().slice(0,10),metrics:{sessions:sum('sessions'),visitors:sum('visitors'),page_views:sum('page_views'),conversions:sum('conversions'),analytics_snapshots:selected.length,campaigns:campaigns.length,content_items:content.length,published_items:content.filter(x=>x.status==='published').length,spend:campaigns.reduce((a,x)=>a+Number(x.spend||0),0)},summary:selected.length?tr('monthly_summary')+': '+selected.length+' '+tr('record'):tr('no_analytics')};
}
function renderReports(){
 const report=makeReport(),m=report.metrics;
 $('#viewPanel').innerHTML='<section class="be-card"><div class="be-toolbar"><div><h2>'+tr('reports')+'</h2><p>'+tr('metrics_disclaimer')+'</p></div><div><input id="reportMonth" type="month" class="be-search" value="'+escapeHtml(state.month)+'"></div></div><div class="be-metric-grid">'+[['sessions',m.sessions],['visitors',m.visitors],['pageviews',m.page_views],['conversions',m.conversions]].map(([k,v])=>'<article class="be-metric"><small>'+tr(k)+'</small><strong>'+nice(v)+'</strong><em>'+tr(v===null?'no_analytics':'manual')+'</em></article>').join('')+'</div><div class="be-report-lines"><div class="be-report-line"><span>'+tr('content_total')+'</span><b>'+nice(m.content_items)+'</b></div><div class="be-report-line"><span>'+tr('campaign_total')+'</span><b>'+nice(m.campaigns)+'</b></div><div class="be-report-line"><span>'+tr('spend')+'</span><b>'+nice(m.spend)+'</b></div></div><div class="be-toolbar"><p>'+tr('no_analytics')+'</p><button id="generateReport" class="be-primary" type="button">'+tr('generate_report')+'</button></div><div id="reportFeedback" class="be-feedback"></div></section>';
 $('#reportMonth').addEventListener('change',e=>{state.month=e.target.value||state.month;renderReports();});
 $('#generateReport').addEventListener('click',async()=>{
  const btn=$('#generateReport');btn.disabled=true;
  const {error}=await state.db.from('brand_monthly_reports').upsert({month_start:report.month_start,summary:report.summary,metrics:report.metrics,status:'draft',created_by:state.user.id},{onConflict:'month_start'});
  btn.disabled=false;
  if(error){toast(error.message);return;}
  const full={...report,generated_at:new Date().toISOString(),data_sources:[...new Set(selectedSources())]};
  const blob=new Blob([JSON.stringify(full,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='adland-growth-'+state.month+'.json';a.click();URL.revokeObjectURL(url);
  $('#reportFeedback').textContent=tr('report_saved');toast(tr('report_saved'));
  await loadTable('reports','brand_monthly_reports');
 });
}
function selectedSources(){return [...new Set((state.data.analytics||[]).map(x=>x.source||'manual'))];}
function renderTeam(){
 const rows=state.data.team||[];
 const form='<form id="inviteForm" class="be-toolbar"><div><h2>'+tr('team')+'</h2><p>'+tr('access_note')+'</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><input class="be-search" name="email" type="email" placeholder="'+tr('member_email')+'" required><select class="be-role-select" name="role"><option value="admin">'+tr('admin')+'</option><option value="editor">'+tr('editor')+'</option><option value="analyst">'+tr('analyst')+'</option><option value="product_manager">'+tr('product_manager')+'</option><option value="campaign_manager">'+tr('campaign_manager')+'</option><option value="viewer">'+tr('viewer')+'</option></select><button class="be-btn-small" type="submit">'+tr('invite')+'</button></div></form>';
 const body=rows.length?'<div class="be-table-wrap"><table class="be-table"><thead><tr><th>'+tr('email')+'</th><th>'+tr('role')+'</th><th>'+tr('status')+'</th><th>'+tr('actions')+'</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+escapeHtml(x.email)+'</td><td><select class="be-role-select" data-role-member="'+escapeHtml(x.user_id)+'">'+['admin','editor','analyst','product_manager','campaign_manager','viewer'].map(r=>'<option value="'+r+'" '+(x.role===r?'selected':'')+'>'+tr(r)+'</option>').join('')+'</select></td><td>'+escapeHtml(tr(x.is_active?'active':'inactive'))+'</td><td><div class="be-row-actions"><button type="button" data-member-permissions="'+escapeHtml(x.user_id)+'">Permissions</button><button type="button" data-member-action="'+(x.is_active?'deactivate':'activate')+'" data-member-id="'+escapeHtml(x.user_id)+'">'+(x.is_active?'Disable':'Enable')+'</button><button type="button" data-member-action="remove" data-member-id="'+escapeHtml(x.user_id)+'">'+tr('delete')+'</button></div></td></tr>').join('')+'</tbody></table></div>':'<div class="be-empty"><span>?</span>'+tr('no_data')+'</div>';
 $('#viewPanel').innerHTML='<section class="be-card">'+form+'<div class="be-integration-note">'+tr('access_note')+' Module-level permission overrides are available for each member.</div><div style="height:16px"></div>'+body+'</section>';
 $('#inviteForm').addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);await memberAction({action:'invite',email:fd.get('email'),role:fd.get('role')});});
 $$('[data-role-member]').forEach(el=>el.addEventListener('change',async()=>memberAction({action:'set_role',user_id:el.dataset.roleMember,role:el.value})));
 $$('[data-member-action]').forEach(el=>el.addEventListener('click',async()=>memberAction({action:el.dataset.memberAction,user_id:el.dataset.memberId})));
 $$('[data-member-permissions]').forEach(el=>el.addEventListener('click',async()=>openPermissionEditor(el.dataset.memberPermissions)));
}
async function openPermissionEditor(userId){
 if(state.role!=='owner'){toast(tr('access_restricted'));return;}
 const member=(state.data.team||[]).find(x=>x.user_id===userId);if(!member)return;
 const {data,error}=await state.db.from('brand_member_permissions').select('module,can_view,can_manage,can_approve,can_publish').eq('user_id',userId);
 if(error){toast('Permission storage is not ready. Apply the pending permissions migration first.');return;}
 state.permissionMember=userId;
 const current=new Map((data||[]).map(x=>[x.module,x]));
 const labels={content:'Content & journal',social:'Social channels',campaigns:'Campaigns',analytics:'Traffic analytics',products:'Products',assets:'Official assets',reports:'Growth reports'};
 const fields=MODULES.map(module=>{
  const row=current.get(module)||{can_view:(capabilities[member.role]||[]).includes(module),can_manage:(capabilities[member.role]||[]).includes(module)};
  const checks=[['view','View'],['manage','Manage'],['approve','Approve'],['publish','Publish']];
  return '<fieldset class="be-permission-row"><legend>'+labels[module]+'</legend>'+checks.map(([key,label])=>'<label class="be-permission-check"><input type="checkbox" name="'+module+'_can_'+key+'" '+(row['can_'+key]?'checked':'')+'><span>'+label+'</span></label>').join('')+'</fieldset>';
 }).join('');
 $('#permissionTitle').textContent='Permissions ? '+member.email;
 $('#permissionFields').innerHTML=fields;
 $('#permissionDialog').showModal();
}
async function saveMemberPermissions(event){
 event.preventDefault();if(state.role!=='owner'||!state.permissionMember)return;
 const form=new FormData(event.currentTarget);
 const permissions=MODULES.map(module=>{
  const can_manage=form.has(module+'_can_manage');
  const can_approve=form.has(module+'_can_approve');
  const can_publish=form.has(module+'_can_publish');
  return {module,can_view:form.has(module+'_can_view')||can_manage||can_approve||can_publish,can_manage,can_approve,can_publish};
 });
 const userId=state.permissionMember;
 const saved=await memberAction({action:'set_permissions',user_id:userId,permissions});
 if(!saved)return;
 $('#permissionDialog').close();state.permissionMember=null;
}
async function memberAction(body){
 if(state.role!=='owner'){toast(tr('access_restricted'));return false;}
 const {data,error}=await state.db.functions.invoke('manage-brand-member',{body});
 if(error){toast(error.message);return false;}
 toast(body.action==='invite'?(data?.invitation_sent===false?tr('saved'):tr('invite_sent')):body.action==='remove'?tr('member_removed'):tr('role_updated'));
 await loadTable('team','brand_members');renderTeam();return true;
}

const AI_ENDPOINT='http://127.0.0.1:8765';
const AI_TOKEN_KEY='adland-ai-pairing-token';
const AI_MASKED_TOKEN='************';
function aiToken(){try{return sessionStorage.getItem(AI_TOKEN_KEY)||'';}catch(_){return '';}}
function aiHeaders(){return {'Content-Type':'application/json','Authorization':'Bearer '+aiToken()};}
function renderAssistant(){
 const connected=Boolean(aiToken());
 const intro=state.lang==='fa'
  ?'\u0627\u06cc\u0646 \u06af\u0641\u062a\u200c\u0648\u06af\u0648 \u0645\u062e\u0635\u0648\u0635 AdLand \u0627\u0633\u062a. \u062f\u0633\u062a\u06cc\u0627\u0631 \u0645\u06cc\u200c\u062a\u0648\u0627\u0646\u062f \u0641\u0627\u06cc\u0644\u200c\u0647\u0627\u06cc \u067e\u0631\u0648\u0698\u0647 \u0631\u0627 \u0628\u0631\u0631\u0633\u06cc \u06a9\u0646\u062f\u060c \u067e\u06cc\u0634\u200c\u0646\u0648\u06cc\u0633 \u0645\u0642\u0627\u0644\u0647 \u0628\u0633\u0627\u0632\u062f \u0648 \u067e\u06cc\u0634\u0646\u0647\u0627\u062f \u0641\u0646\u06cc \u0622\u0645\u0627\u062f\u0647 \u06a9\u0646\u062f. \u0647\u06cc\u0686 \u062a\u063a\u06cc\u06cc\u0631\u06cc \u062e\u0648\u062f\u06a9\u0627\u0631 \u0645\u0646\u062a\u0634\u0631 \u0646\u0645\u06cc\u200c\u0634\u0648\u062f.'
  :'This chat is dedicated to AdLand. It can inspect project files, analyze available facts, create private article drafts and prepare change proposals. Code changes and publishing are never automatic.';
 const labels=state.lang==='fa'
  ?{pair:'\u06a9\u0644\u06cc\u062f \u0627\u062a\u0635\u0627\u0644 \u0645\u062d\u0644\u06cc',paste:'\u06a9\u0644\u06cc\u062f \u062e\u0635\u0648\u0635\u06cc \u0631\u0627 \u0648\u0627\u0631\u062f \u06a9\u0646',connect:'\u0627\u062a\u0635\u0627\u0644',token:'\u06a9\u0644\u06cc\u062f \u0641\u0642\u0637 \u062f\u0631 \u0647\u0645\u06cc\u0646 \u0646\u0634\u0633\u062a \u0645\u0631\u0648\u0631\u06af\u0631 \u0646\u06af\u0647\u062f\u0627\u0631\u06cc \u0645\u06cc\u200c\u0634\u0648\u062f.',prompt:'\u0645\u062b\u0644\u0627\u064b \u0648\u0636\u0639\u06cc\u062a \u067e\u0631\u0648\u0698\u0647 \u0633\u0627\u06cc\u062a \u0631\u0627 \u0628\u0631\u0631\u0633\u06cc \u06a9\u0646 \u0648 \u0645\u0634\u06a9\u0644\u0627\u062a \u0645\u0647\u0645 \u0631\u0627 \u062a\u0648\u0636\u06cc\u062d \u0628\u062f\u0647...',fresh:'\u06af\u0641\u062a\u200c\u0648\u06af\u0648\u06cc \u062c\u062f\u06cc\u062f',send:'\u0627\u0631\u0633\u0627\u0644 \u067e\u06cc\u0627\u0645',foot:'\u0645\u062f\u0644 \u0645\u062d\u0644\u06cc \u0631\u0648\u06cc ARADPC \u0627\u062c\u0631\u0627 \u0645\u06cc\u200c\u0634\u0648\u062f\u061b \u0627\u06cc\u0646 \u0635\u0641\u062d\u0647 \u0641\u0642\u0637 \u0631\u0627\u0628\u0637 \u0686\u062a \u0627\u0633\u062a.'}
  :{pair:'Local pairing token',paste:'Paste the private token',connect:'Pair',token:'The token is kept in this browser tab session only.',prompt:'Ask AdLand Intelligence to inspect, analyze or draft?',fresh:'New chat',send:'Send message',foot:'The local model runs on ARADPC; this page is the chat interface, not a separate desktop app.'};
 $('#viewPanel').innerHTML='<section class="be-card ai-chat-card"><div class="ai-chat-top"><div><span class="be-kicker">ADLAND / INTELLIGENCE</span><h2>AdLand Intelligence</h2><p>'+escapeHtml(intro)+'</p></div><span id="aiStatus" class="ai-status">'+(connected?'PAIRED':'NOT PAIRED')+'</span></div><div class="ai-pair-row"><label for="aiPairToken">'+labels.pair+'</label><input id="aiPairToken" type="password" autocomplete="off" placeholder="'+labels.paste+'" value="'+(connected?AI_MASKED_TOKEN:'')+'"><button id="aiPairButton" class="be-secondary" type="button">'+labels.connect+'</button><small>'+labels.token+'</small></div><div id="aiMessages" class="ai-messages" aria-live="polite"></div><form id="aiChatForm" class="ai-compose"><textarea id="aiPrompt" rows="2" maxlength="12000" placeholder="'+labels.prompt+'" required></textarea><div><button id="aiClear" class="be-secondary" type="button">'+labels.fresh+'</button><button id="aiSend" class="be-primary" type="submit">'+labels.send+' ↗</button></div></form><p class="ai-footnote">'+labels.foot+'</p></section>';
 if(!state.assistantMessages.length){
  appendAIBubble('assistant',state.lang==='fa'?'\u0633\u0644\u0627\u0645. \u0645\u0646 AdLand Intelligence \u0647\u0633\u062a\u0645. \u0645\u06cc\u200c\u062a\u0648\u0627\u0646\u0645 \u0633\u0627\u062e\u062a\u0627\u0631 \u067e\u0631\u0648\u0698\u0647 \u0631\u0627 \u0628\u0631\u0631\u0633\u06cc \u06a9\u0646\u0645\u060c \u0627\u0637\u0644\u0627\u0639\u0627\u062a \u0648\u0627\u0642\u0639\u06cc \u0631\u0627 \u062a\u062d\u0644\u06cc\u0644 \u06a9\u0646\u0645\u060c \u0645\u0642\u0627\u0644\u0647 \u067e\u06cc\u0634\u200c\u0646\u0648\u06cc\u0633 \u0628\u0633\u0627\u0632\u0645 \u06cc\u0627 \u067e\u06cc\u0634\u0646\u0647\u0627\u062f \u0641\u0646\u06cc \u0622\u0645\u0627\u062f\u0647 \u06a9\u0646\u0645. \u0627\u0632 \u06a9\u062c\u0627 \u0634\u0631\u0648\u0639 \u06a9\u0646\u06cc\u0645\u061f':'Hello. I am AdLand Intelligence. I can inspect the project, analyze available facts, create article drafts, and prepare technical change proposals. What should we work on?',false);
 }else state.assistantMessages.forEach(m=>appendAIBubble(m.role,m.content,false));
 $('#aiPairButton').addEventListener('click',pairAI);
 $('#aiChatForm').addEventListener('submit',sendAIMessage);
 $('#aiClear').addEventListener('click',()=>{state.assistantMessages=[];renderAssistant();});
 if(connected)checkAIHealth();
}
function appendAIBubble(role,content,store=true){
 const list=$('#aiMessages');if(!list)return;
 const item=document.createElement('article');item.className='ai-message '+(role==='user'?'from-user':'from-ai');
 const label=document.createElement('small');label.textContent=role==='user'?'YOU':'ADLAND INTELLIGENCE';
 const body=document.createElement('p');body.textContent=String(content||'');item.append(label,body);list.append(item);list.scrollTop=list.scrollHeight;
 if(store){state.assistantMessages.push({role,content:String(content||'')});state.assistantMessages=state.assistantMessages.slice(-16);}
}
async function checkAIHealth(){
 const status=$('#aiStatus');if(!status||!aiToken())return;
 status.textContent=state.lang==='fa'?'\u062f\u0631 \u062d\u0627\u0644 \u0628\u0631\u0631\u0633\u06cc\u2026':'Checking…';
 try{
  const response=await fetch(AI_ENDPOINT+'/health',{headers:{'Authorization':'Bearer '+aiToken()},cache:'no-store'});
  const data=await response.json();if(!response.ok||!data.ok)throw new Error('Gateway unavailable.');
  status.textContent=(state.lang==='fa'?'\u0645\u062a\u0635\u0644 \u00b7 ':'CONNECTED · ')+data.model;
 }catch(_){status.textContent=state.lang==='fa'?'\u0622\u0641\u0644\u0627\u06cc\u0646':'OFFLINE';}
}
async function pairAI(){
 if(state.role!=='owner'){toast(tr('access_restricted'));return;}
 const field=$('#aiPairToken');
 const entered=field.value.trim();
 const token=entered===AI_MASKED_TOKEN?aiToken():entered;
 if(!token){toast(state.lang==='fa'?'\u06a9\u0644\u06cc\u062f \u0627\u062a\u0635\u0627\u0644 \u062e\u0635\u0648\u0635\u06cc \u0631\u0627 \u0648\u0627\u0631\u062f \u06a9\u0646.':'Enter the pairing token first.');return;}
 const status=$('#aiStatus');status.textContent=state.lang==='fa'?'\u062f\u0631 \u062d\u0627\u0644 \u0627\u062a\u0635\u0627\u0644\u2026':'Connecting…';
 try{
  const response=await fetch(AI_ENDPOINT+'/health',{headers:{'Authorization':'Bearer '+token},cache:'no-store'});
  const data=await response.json();if(!response.ok||!data.ok)throw new Error(data.error||'Local gateway did not respond.');
  sessionStorage.setItem(AI_TOKEN_KEY,token);
  status.textContent=(state.lang==='fa'?'\u0645\u062a\u0635\u0644 \u00b7 ':'CONNECTED · ')+data.model;
  field.value=AI_MASKED_TOKEN;
  toast(state.lang==='fa'?'\u062f\u0633\u062a\u06cc\u0627\u0631 AdLand \u0645\u062a\u0635\u0644 \u0634\u062f.':'AdLand Intelligence connected.');
 }catch(error){
  status.textContent=state.lang==='fa'?'\u0622\u0641\u0644\u0627\u06cc\u0646':'OFFLINE';
  toast((state.lang==='fa'?'\u0627\u062a\u0635\u0627\u0644 \u0628\u0631\u0642\u0631\u0627\u0631 \u0646\u0634\u062f: ':'Connection failed: ')+error.message);
 }
}
async function sendAIMessage(event){
 event.preventDefault();
 if(state.role!=='owner'){toast(tr('access_restricted'));return;}
 if(state.assistantBusy)return;
 const prompt=$('#aiPrompt').value.trim();if(!prompt)return;
 if(!aiToken()){toast(state.lang==='fa'?'\u0627\u0628\u062a\u062f\u0627 \u06a9\u0644\u06cc\u062f \u0627\u062a\u0635\u0627\u0644 \u0645\u062d\u0644\u06cc \u0631\u0627 \u0648\u0627\u0631\u062f \u0648 \u0645\u062a\u0635\u0644 \u06a9\u0646.':'Pair the local gateway first.');return;}
 appendAIBubble('user',prompt);$('#aiPrompt').value='';state.assistantBusy=true;
 const button=$('#aiSend');button.disabled=true;button.textContent=state.lang==='fa'?'\u062f\u0631 \u062d\u0627\u0644 \u067e\u0631\u062f\u0627\u0632\u0634\u2026':'Thinking…';
 const wait=document.createElement('article');wait.className='ai-message from-ai ai-thinking';wait.textContent=state.lang==='fa'?'\u062f\u0631 \u062d\u0627\u0644 \u0628\u0631\u0631\u0633\u06cc AdLand\u2026':'Inspecting AdLand…';$('#aiMessages').append(wait);
 try{
  const response=await fetch(AI_ENDPOINT+'/chat',{method:'POST',headers:aiHeaders(),body:JSON.stringify({messages:state.assistantMessages.slice(-16)})});
  const data=await response.json();if(!response.ok)throw new Error(data.error||'AI request failed.');
  wait.remove();appendAIBubble('assistant',data.reply||'No response was returned.');$('#aiStatus').textContent=(state.lang==='fa'?'\u0645\u062a\u0635\u0644 \u00b7 ':'CONNECTED · ')+(data.model||'LOCAL MODEL');
 }catch(error){
  wait.remove();
  appendAIBubble('assistant',(state.lang==='fa'?'\u062e\u0637\u0627 \u062f\u0631 \u0627\u062c\u0631\u0627\u06cc \u062f\u0633\u062a\u06cc\u0627\u0631: ':'Local engine error: ')+error.message);
 }finally{
  state.assistantBusy=false;button.disabled=false;button.textContent=(state.lang==='fa'?'\u0627\u0631\u0633\u0627\u0644 \u067e\u06cc\u0627\u0645':'Send message')+' ↗';
 }
}
function renderView(){
 if(MODULES.includes(state.view)&&!canView(state.view)){state.view='overview';toast(tr('access_restricted'));}
 if(state.view==='team'&&state.role!=='owner'){state.view='overview';toast(tr('access_restricted'));}
 if(state.view==='assistant'&&state.role!=='owner'){try{sessionStorage.removeItem('adland-ai-pairing-token');}catch(_){}state.view='overview';toast(tr('access_restricted'));}
 const meta={
 overview:['overview','overview_desc'],content:['content_calendar','content_note'],social:['social','social_note'],campaigns:['campaigns','campaigns'],analytics:['analytics','traffic_note'],products:['products','products'],assets:['assets','asset_note'],reports:['reports','metrics_disclaimer'],team:['team','access_note'],assistant:['ai_title','ai_desc']
 }[state.view]||['overview','overview_desc'];
 $('#viewTitle').textContent=tr(meta[0]);$('#viewDescription').textContent=tr(meta[1]);$$('[data-view]', $('#engineNav')).forEach(b=>b.classList.toggle('active',b.dataset.view===state.view));
 if(state.view==='assistant')renderAssistant();else if(state.view==='overview')renderOverview();else if(state.view==='reports')renderReports();else if(state.view==='assets')renderAssets();else if(state.view==='team')renderTeam();else if(state.view==='analytics')renderAnalytics();else renderCrud(state.view);
}
async function loadTable(key,table){
 const {data,error}=await state.db.from(table).select('*').order('created_at',{ascending:false}).limit(500);
 if(error)throw error;
 state.data[key]=data||[];
}
async function loadAll(){
 const panel=$('#viewPanel');panel.innerHTML='<div class="be-empty"><span>?</span>'+tr('loading')+'</div>';
 try{
  const tasks=[];
  const tableMap={content:'brand_content',social:'brand_social_channels',campaigns:'brand_campaigns',products:'brand_products',assets:'brand_assets',analytics:'brand_analytics_snapshots',reports:'brand_monthly_reports'};
  for(const [module,table] of Object.entries(tableMap)){
   if(canView(module))tasks.push(loadTable(module,table));
   else state.data[module]=[];
  }
  await Promise.all(tasks);
  if(state.role==='owner')await loadTable('team','brand_members');
  renderView();
 }catch(error){panel.innerHTML='<div class="be-empty"><span>!</span>'+tr('load_error')+'<br>'+escapeHtml(error.message||'')+'</div>';console.error('[AdLand Brand Engine]',error);}
}
async function syncProducts(){
 try{
  const response=await fetch('../app-manifest.json',{cache:'no-store'});
  if(!response.ok)throw new Error('Public product manifest could not be loaded.');
  const manifest=await response.json();
  const records=(manifest.apps||[]).map(app=>({name:app.name,slug:String(app.site||app.name).replace(/^\/+|\/+$/g,'').split('/').pop().toLowerCase(),product_type:'AdLand product',platform:Object.keys(app.platforms||{}).join(', '),version:app.version||null,status:'available',url:app.site?new URL('../'+app.site,location.href).href:null,notes:'Synced from public app-manifest.json · '+manifest.generatedAt}));
  const {error}=await state.db.from('brand_products').upsert(records,{onConflict:'slug'});
  if(error)throw error;
  toast(tr('imported'));await loadTable('products','brand_products');renderView();
 }catch(error){toast(error.message||tr('load_error'));}
}
function safeFileName(name){return String(name).normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,120)||'asset';}
async function saveAsset(fd){
 const file=fd.get('file');if(!(file instanceof File)||!file.size)throw new Error('Choose a file first.');
 if(file.size>20*1024*1024)throw new Error('File is larger than 20 MB.');
 const path=state.user.id+'/'+crypto.randomUUID()+'-'+safeFileName(file.name);
 const {error:uploadError}=await state.db.storage.from('brand-assets').upload(path,file,{cacheControl:'3600',upsert:false,contentType:file.type||'application/octet-stream'});
 if(uploadError)throw uploadError;
 const {error}=await state.db.from('brand_assets').insert({object_path:path,file_name:file.name,display_name:fd.get('display_name')||file.name,category:fd.get('category')||'other',mime_type:file.type||'application/octet-stream',bytes:file.size,usage_notes:fd.get('usage_notes')||''});
 if(error){await state.db.storage.from('brand-assets').remove([path]);throw error;}
 $('#recordDialog').close();toast(tr('saved'));await loadTable('assets','brand_assets');renderAssets();
}
async function openAsset(id){
 const row=state.data.assets.find(x=>x.id===id);if(!row)return;
 const {data,error}=await state.db.storage.from('brand-assets').createSignedUrl(row.object_path,120);
 if(error){toast(error.message);return;}
 window.open(data.signedUrl,'_blank','noopener,noreferrer');
}
async function deleteAsset(id){
 const row=state.data.assets.find(x=>x.id===id);if(!row||!confirm(tr('confirm_delete')))return;
 const {error}=await state.db.from('brand_assets').delete().eq('id',id);
 if(error){toast(error.message);return;}
 await state.db.storage.from('brand-assets').remove([row.object_path]);
 toast(tr('deleted'));await loadTable('assets','brand_assets');renderAssets();
}
async function saveRecord(event){
 event.preventDefault();
 const fd=new FormData(event.currentTarget);
 if(state.formType==='asset'){try{await saveAsset(fd);}catch(e){toast(e.message);}return;}
 const type=state.formType,config=schema[type],payload={};
 for(const [key,fieldType] of config.fields.map(x=>[x[0],x[1]])){
  let val=fd.get(key);
  if(fieldType==='number')val=val===''?null:Number(val);
  else if(fieldType==='datetime-local')val=val?new Date(val).toISOString():null;
  else if(key==='tags')val=String(val||'').split(',').map(x=>x.trim()).filter(Boolean);
  else val=String(val??'').trim();
  if(val===''&&!['tags'].includes(key))val=null;
  payload[key]=val;
 }
 if(type==='content'&&!payload.slug)payload.slug=slugify(payload.title_en||payload.title_fa||('post-'+Date.now()));
 if(type==='products'&&!payload.slug)payload.slug=slugify(payload.name||('product-'+Date.now()));
 const table=config.table;
 const query=state.formRecord?state.db.from(table).update(payload).eq('id',state.formRecord.id):state.db.from(table).insert(payload);
 const {error}=await query;
 if(error){toast(error.message);return;}
 $('#recordDialog').close();toast(tr('saved'));await loadTable(type,table);renderView();
}
function slugify(value){return String(value||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80)||'entry-'+Date.now();}
async function deleteRecord(type,id){
 if(!confirm(tr('confirm_delete')))return;
 const {error}=await state.db.from(schema[type].table).delete().eq('id',id);
 if(error){toast(error.message);return;}
 toast(tr('deleted'));await loadTable(type,schema[type].table);renderView();
}
async function transitionContent(id,action){
 if(!['approve','publish'].includes(action))return;
 const payload={status:action==='approve'?'approved':'published',updated_at:new Date().toISOString()};
 const {error}=await state.db.from('brand_content').update(payload).eq('id',id);
 if(error){toast(error.message);return;}
 toast(tr(action==='approve'?'approval_saved':'publication_saved'));
 await loadTable('content','brand_content');renderView();
}
function bindPanel(){
 $('#viewPanel').addEventListener('click',async e=>{
  const transition=e.target.closest('[data-transition]');if(transition){await transitionContent(transition.dataset.id,transition.dataset.transition);return;}
  const viewBtn=e.target.closest('[data-view]');if(viewBtn){state.view=viewBtn.dataset.view;renderView();return;}
  const add=e.target.closest('[data-add]');if(add){if(add.dataset.add==='asset')showAssetForm();else showForm(add.dataset.add);return;}
  const edit=e.target.closest('[data-edit]');if(edit){const type=state.view,row=state.data[type].find(x=>x.id===edit.dataset.edit);if(row)showForm(type,row);return;}
  const del=e.target.closest('[data-delete]');if(del){await deleteRecord(state.view,del.dataset.delete);return;}
  const open=e.target.closest('[data-open-asset]');if(open){await openAsset(open.dataset.openAsset);return;}
  const delAsset=e.target.closest('[data-delete-asset]');if(delAsset){await deleteAsset(delAsset.dataset.deleteAsset);return;}
  if(e.target.closest('#importProducts'))await syncProducts();
 });
}
async function enterApp(user){
 if(!user){try{sessionStorage.removeItem('adland-ai-pairing-token');}catch(_){}state.assistantMessages=[];state.user=null;state.role=null;showOnly('authView');return;}
 if(!user.email_confirmed_at){await state.db.auth.signOut();showOnly('accessDenied');return;}
 state.user=user;
 const isOwner=String(user.email||'').toLowerCase()===OWNER_EMAIL;
 if(isOwner){state.role='owner';}
 else{
  const {data:member,error}=await state.db.from('brand_members').select('role,is_active').eq('user_id',user.id).maybeSingle();
  if(error){$('#accessDenied').querySelector('p').textContent=error.message;showOnly('accessDenied');return;}
  if(!member||!member.is_active){showOnly('accessDenied');return;}
  state.role=member.role;
 }
 if(state.role!=='owner'){
  const {data:permissionRows,error:permissionError}=await state.db.from('brand_member_permissions').select('module,can_view,can_manage,can_approve,can_publish').eq('user_id',user.id);
  if(permissionError&&permissionError.code!=='42P01'){console.warn('[AdLand permissions]',permissionError.message);}
  state.data.permissions=permissionRows||[];
 }else state.data.permissions=[];
 $('#teamNav').hidden=state.role!=='owner';
 $('#assistantNav').hidden=state.role!=='owner';
 MODULES.forEach(module=>{const nav=$('[data-view="'+module+'"]');if(nav)nav.hidden=!canView(module);});
 $('#userEmail').textContent=user.email||'—';$('#userAvatar').textContent=(user.email||'A').slice(0,1).toUpperCase();$('#userRole').textContent=roleLabel(state.role);
 showOnly('engineApp');await loadAll();
}
async function boot(){
 setLanguage('fa');
 $('#languageToggle').addEventListener('click',()=>setLanguage(state.lang==='fa'?'en':'fa'));
 $('#cancelRecord').addEventListener('click',()=>$('#recordDialog').close());
 $('#recordForm').addEventListener('submit',saveRecord);
 $('#permissionForm').addEventListener('submit',saveMemberPermissions);
 $('#cancelPermissions').addEventListener('click',()=>$('#permissionDialog').close());
 $('#closePermissionDialog').addEventListener('click',()=>$('#permissionDialog').close());
 $('#signOutButton').addEventListener('click',async()=>{try{sessionStorage.removeItem('adland-ai-pairing-token');}catch(_){}state.assistantMessages=[];await state.db?.auth.signOut();state.user=null;state.role=null;showOnly('authView');});
 $('#deniedSignOut').addEventListener('click',async()=>{try{sessionStorage.removeItem('adland-ai-pairing-token');}catch(_){}await state.db?.auth.signOut();state.user=null;state.role=null;showOnly('authView');});
 $('#signInForm').addEventListener('submit',async e=>{
  e.preventDefault();const btn=$('#sendLinkButton'),email=$('#emailInput').value.trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){toast(tr('invalid_email'));return;}
  btn.disabled=true;$('#authFeedback').textContent=tr('sending');
  const emailRedirectTo=location.origin+location.pathname;
  let {error}=await state.db.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo}});
  if(error&&email==='aradprogramming@gmail.com'){
    const activation=await state.db.auth.signUp({email,options:{emailRedirectTo}});
    const owner=activation.data?.user;
    const identities=owner?.identities;
    if(!activation.error&&owner&&Array.isArray(identities)&&identities.length>0){
      btn.disabled=false;
      $('#authFeedback').textContent=state.lang==='fa'?'پیام فعال‌سازی حساب مالک ارسال شد. ایمیل را تأیید کن و سپس از همین صفحه وارد شو.':'An owner activation link was sent. Confirm the email, then sign in here.';
      return;
    }
    if(activation.error)error=activation.error;
    else error={message:state.lang==='fa'?'حساب مالک ممکن است از قبل وجود داشته باشد. ایمیل را بررسی کن یا تنظیمات ورود را بررسی کن.':'The owner account may already exist. Check the inbox or review the Auth setup.'};
  }
  btn.disabled=false;$('#authFeedback').textContent=error?error.message:(state.lang==='fa'?'اگر این ایمیل دعوت شده و تأیید شده باشد، لینک ورود ارسال می‌شود. ایمیلت را بررسی کن.':'If this email is invited and verified, a sign-in link will arrive shortly. Check your inbox.');
 });
 $('#engineNav').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(!b)return;state.view=b.dataset.view;renderView();});
 bindPanel();
 if(!cfg.configured||!cfg.url||!cfg.publishableKey||!window.supabase?.createClient){showOnly('setupNotice');return;}
 try{state.db=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});}
 catch(e){$('#setupNotice').querySelector('p').textContent=e.message;showOnly('setupNotice');return;}
 state.db.auth.onAuthStateChange((_event,session)=>{queueMicrotask(()=>enterApp(session?.user||null));});
 const {data,error}=await state.db.auth.getUser();
 if(error&&error.name!=='AuthSessionMissingError'){console.warn('[AdLand auth]',error);}
 await enterApp(data?.user||null);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
