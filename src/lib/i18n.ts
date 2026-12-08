export type Locale = 'my' | 'en';

export const LOCALE_COOKIE = 'bs_locale';

export function normalizeLocale(value: string | undefined | null): Locale {
  return value === 'en' ? 'en' : 'my';
}

/**
 * English copy keyed by the Burmese source string. Burmese is the source of
 * truth in the UI; a missing key falls back to Burmese rather than crashing.
 */
export const EN: Record<string, string> = {
  // ---------------------------------- nav / shell
  'မင်္ဂလာ စာအုပ်တိုက်': 'Mingala Book House',
  'မြန်မာစာဖတ်သူများအတွက် ဒစ်ဂျစ်တယ် စာအုပ်ဆိုင်': 'A digital bookshop for Myanmar readers',
  'စာအုပ်များ': 'Books',
  'Order စစ်ရန်': 'Check order',
  'အုပ်ချုပ်သူ': 'Admin',
  'ပင်မစာမျက်နှာသို့': 'Back to home',
  'ပင်မ လမ်းညွှန်': 'Main navigation',
  'အုပ်ချုပ်သူ လမ်းညွှန်': 'Admin navigation',
  'ဖွင့်နေပါသည်…': 'Loading…',
  'တစ်ခုခု မှားယွင်းသွားပါသည်': 'Something went wrong',
  'စာမျက်နှာကို ပြန်လည်ဖွင့်ကြည့်ပါ။ ပြဿနာ ဆက်ဖြစ်နေပါက အုပ်ချုပ်သူကို ဆက်သွယ်ပါ။':
    'Reload the page. If the problem continues, contact the administrator.',
  'ရည်ညွှန်း': 'Reference',
  'ထပ်မံကြိုးစားရန်': 'Try again',
  'စာမျက်နှာ ရှာမတွေ့ပါ': 'Page not found',
  'လင့်သည် မှားယွင်းနေခြင်း သို့မဟုတ် စာအုပ်ကို ဖယ်ရှားထားခြင်း ဖြစ်နိုင်ပါသည်။':
    'The link may be incorrect, or the book may have been removed.',
  'မျက်နှာဖုံး မရှိပါ': 'No cover',
  'မျက်နှာဖုံး': 'Cover',
  'စာအုပ် ဒေါင်းလုဒ်': 'Book download',
  'ကျပ်': 'MMK',

  // ---------------------------------- home
  'မြန်မာ · ဒစ်ဂျစ်တယ် စာအုပ်': 'Myanmar · Digital books',
  'စာအုပ်များ ကြည့်ရန်': 'Browse books',
  'ဘယ်လိုဝယ်ယူရမလဲ': 'How it works',
  'စာအုပ်ရွေးပြီး မှာယူပါ။ အမည်၊ ဖုန်းနံပါတ်နှင့် အီးမေးလ် ဖြည့်ပါ။':
    'Pick a book and order it. Enter your name, phone number and email.',
  'ဘဏ် သို့မဟုတ် ဝေါလက်သို့ ငွေလွှဲပြီး ငွေလွှဲပြေစာ ပုံကို တင်ပါ။':
    'Transfer the amount to the listed bank or wallet, then upload the receipt.',
  'အုပ်ချုပ်သူ အတည်ပြုပြီးပါက အီးမေးလ်မှ လုံခြုံသော ဒေါင်းလုဒ်လင့်ကို ရယူပါ။':
    'Once the admin approves, you receive a secure download link by email.',
  'ရရှိနိုင်သော စာအုပ်များ': 'Available books',
  '{count} အုပ်': '{count} titles',
  'စာအုပ်များ မရှိသေးပါ': 'No books yet',
  'အုပ်ချုပ်သူက စာအုပ်အသစ်များ ထည့်သွင်းပြီးပါက ဤနေရာတွင် ပေါ်လာပါမည်။':
    'New titles will appear here once the administrator adds them.',
  'လုံခြုံမှု': 'Privacy',
  'သင့်အချက်အလက်နှင့် စာအုပ်ဖိုင်များကို သီးသန့် ထိန်းသိမ်းပါသည်':
    'Your details and book files stay private',
  'PDF ဖိုင်များနှင့် ငွေလွှဲပြေစာများကို အများပြည်သူ ကြည့်ရှုနိုင်သော နေရာတွင် မထားရှိပါ။ အတည်ပြုပြီး မှာယူမှုများအတွက်သာ ကုဒ်ဖြင့် ကာကွယ်ထားသော ဒေါင်းလုဒ်လင့် ထုတ်ပေးပါသည်။':
    'PDFs and transfer receipts are never placed in a public location. Only approved orders receive a protected download link.',
  'မှာယူမှု အခြေအနေ စစ်ရန်': 'Check an order',
  'မှာယူမည်': 'Order',
  'အသေးစိတ်': 'Details',

  // ---------------------------------- footer
  'မင်္ဂလာ စာအုပ်တိုက် — မြန်မာ ဒစ်ဂျစ်တယ် စာအုပ်': 'Mingala Book House — Myanmar digital books',
  'ငွေလွှဲပြေစာများကို လုံခြုံစွာ သိမ်းဆည်းပြီး အုပ်ချုပ်သူသာ ကြည့်ရှုနိုင်ပါသည်။':
    'Transfer receipts are stored privately and only the administrator can view them.',
  'မှာယူမှုအခြေအနေနှင့် ဒေါင်းလုဒ်လင့်များကို အီးမေးလ်ဖြင့် ပေးပို့ပါသည်။':
    'Order status and download links are delivered by email.',
  'မှာယူမှု': 'Order',
  'စာအုပ်': 'Book',
  'ငွေလွှဲပြေစာ': 'Transfer receipt',
  'အခြေအနေ': 'Status',
  'ပမာဏ': 'Amount',
  'အချိန်': 'Time',
  'ဝယ်ယူသူ': 'Customer',
  'အီးမေးလ်': 'Email',
  'ဖုန်း': 'Phone',
  'ဖုန်းနံပါတ်': 'Phone number',
  'အမည်': 'Name',
  'မှတ်ချက်': 'Note',
  'ရွေးချယ်ရန်': 'Choose',
  'ပိတ်ရန်': 'Close',
  'ပြန်လည်စစ်ဆေးရန်': 'Check again',
  'ကျေးဇူးတင်ပါသည်': 'Thank you',

  // ---------------------------------- book detail
  'PDF ဖိုင် · ဒေါင်းလုဒ်ဖြင့် ဖတ်ရှုနိုင်': 'PDF · read after download',
  'ငွေလွှဲပြေစာ အတည်ပြုပြီးမှ ရရှိမည်': 'Released after receipt approval',
  'ဒစ်ဂျစ်တယ် စာအုပ်': 'Digital book',
  'ရေးသားသူ — {author}': 'By {author}',
  'မာတိကာ': 'Contents',
  'မှာယူပြီးနောက် ငွေလွှဲပြေစာ တင်သွင်းရပါမည်။ အုပ်ချုပ်သူ အတည်ပြုပြီးပါက ဒေါင်းလုဒ်လင့်ကို သင်ဖြည့်ထားသော အီးမေးလ်သို့ ပို့ပေးပါမည်။ လင့်တွင် သက်တမ်းမသတ်မှတ်ထားပါ၊ သို့သော် မှာယူမှုကို ထပ်မံစစ်ဆေးတိုင်း လင့်အသစ် ထွက်ပေါ်ပြီး ယခင်လင့် ပျက်ပြယ်သွားပါမည်။':
    'After ordering you will upload a transfer receipt. Once the admin approves it, a download link is sent to the email you provide. The link has no expiry, but each order lookup issues a new link and revokes the previous one.',

  // ---------------------------------- order page
  'စာအုပ် မှာယူရန်': 'Order this book',
  'ငွေလွှဲပြေစာ တင်သွင်းပြီးနောက် အုပ်ချုပ်သူက စစ်ဆေးအတည်ပြုပါမည်။ အတည်ပြုချက် အီးမေးလ် ရရှိသည်နှင့် ဒေါင်းလုဒ်လင့်ကို အသုံးပြုနိုင်ပါသည်။':
    'After you submit the transfer receipt, an administrator verifies it. When the approval email arrives, you can use the download link.',
  'သင့်မှာယူမှု': 'Your order',
  'PDF · ဒစ်ဂျစ်တယ် စာအုပ်': 'PDF · digital book',
  'ကျသင့်ငွေ': 'Total',
  'ငွေလွှဲပြေစာ မတင်သွင်းမီ ငွေလွှဲပြီးကြောင်း သေချာပါစေ။ အတည်ပြုချိန်တွင် မှာယူမှုအမှတ်နှင့် အီးမေးလ်ကို တွဲဖက်အသုံးပြု၍ အခြေအနေ စစ်နိုင်ပါသည်။':
    'Make sure you have actually transferred the money before uploading the receipt. You can check status later with your order number and email.',
  'အဆင့်များ': 'Steps',
  'ငွေလွှဲပါ': 'Transfer the money',
  'ရွေးချယ်ထားသော အကောင့်သို့ ကျသင့်ငွေ လွှဲပါ။': 'Send the total to the selected account.',
  'ပြေစာ တင်ပါ': 'Upload the receipt',
  'ငွေလွှဲပြေစာ ပုံနှင့် အချက်အလက် ဖြည့်ပါ။': 'Upload the receipt image and fill in your details.',
  'အတည်ပြုချက် စောင့်ပါ': 'Wait for approval',
  'အတည်ပြုပြီးပါက အီးမေးလ်မှ ဒေါင်းလုဒ်လင့် ရပါမည်။': 'The download link arrives by email after approval.',
  'လမ်းကြောင်း': 'Breadcrumb',
  'မှာယူရန်': 'Order',

  // ---------------------------------- order form
  '၁။ ငွေပေးချေမှု နည်းလမ်း ရွေးပါ': '1. Choose a payment method',
  'အောက်ပါ အကောင့်များထဲမှ တစ်ခုသို့ ငွေလွှဲပြီး ပြေစာပုံကို အောက်တွင် တင်ပါ။ အကောင့်နံပါတ်ကို နှိပ်၍ ကူးယူနိုင်ပါသည်။':
    'Transfer to one of the accounts below, then upload the receipt underneath. Tap the account number to copy it.',
  'ငွေပေးချေမှု နည်းလမ်း မရှိသေးပါ။ အုပ်ချုပ်သူကို ဆက်သွယ်ပါ။':
    'No payment methods are available yet. Please contact the administrator.',
  'ကူးယူရန်': 'Copy',
  '၂။ သင့်အချက်အလက်': '2. Your details',
  'အီးမေးလ်သည် မဖြစ်မနေ လိုအပ်ပါသည် — အတည်ပြုချက်နှင့် ဒေါင်းလုဒ်လင့်ကို ထိုလိပ်စာသို့ ပို့ပါမည်။':
    'Email is required — the approval and download link are sent to that address.',
  'ဖုန်းနံပါတ်ကို မှန်ကန်စွာ ဖြည့်ပါ။ ဥပမာ 09xxxxxxxxx': 'Enter a valid phone number, e.g. 09xxxxxxxxx',
  'မှာယူမှု အတည်ပြုချက်နှင့် ဒေါင်းလုဒ်လင့်ကို ဤအီးမေးလ်သို့ ပို့ပါမည်။ မှန်ကန်စွာ ဖြည့်ပါ။':
    'The approval and download link will be sent to this email. Please enter it carefully.',
  'မဖြစ်မနေ မဟုတ်': 'optional',
  'လိုအပ်သည့် အချက်ရှိမှသာ ရေးပါ။ ဘဏ်လျှို့ဝှက်နံပါတ်၊ အတည်ပြုကုဒ် (OTP) စသည်တို့ကို ဤနေရာတွင် လုံးဝ မရေးပါနှင့်။':
    'Only write something if needed. Never enter bank passwords, OTP codes or similar secrets here.',
  '၃။ ငွေလွှဲပြေစာ တင်ပါ': '3. Upload your transfer receipt',
  'JPEG, PNG သို့မဟုတ် WebP ပုံ၊ အများဆုံး ၅ MB။ ပြေစာကို အများပြည်သူ မမြင်နိုင်ပါ။':
    'JPEG, PNG or WebP, up to 5 MB. Receipts are never publicly visible.',
  'ငွေလွှဲပြေစာ ပုံ ရွေးချယ်ပေးပါ။': 'Choose a receipt image.',
  'ပုံအရွယ်အစား ၅ MB ထက် မကျော်ရပါ။': 'The image must not exceed 5 MB.',
  'မှန်ကန်သော ငွေလွှဲပြေစာ ဖြစ်ရမည်။ ဖိုင်အမည် သို့မဟုတ် extension ကို မယုံကြည်ဘဲ ဖိုင်အမျိုးအစားကို စစ်ဆေးပါမည်။':
    'It must be a valid transfer receipt. We verify the file type itself, not just the filename or extension.',
  'တင်သွင်းနေသည်…': 'Submitting…',
  'မှာယူမှု တင်သွင်းမည်': 'Submit order',
  'တင်သွင်းခြင်းဖြင့် သင့်အချက်အလက်ကို မှာယူမှု စစ်ဆေးရန်အတွက်သာ အသုံးပြုမည်ကို သဘောတူပါသည်။':
    'By submitting, you agree that your details are used only to process and verify this order.',
  'အမည် အနည်းဆုံး ၂ လုံး ဖြည့်ပေးပါ။': 'Enter a name of at least 2 characters.',
  'မှန်ကန်သော အီးမေးလ်လိပ်စာ ဖြည့်ပါ။': 'Enter a valid email address.',
  'ငွေပေးချေမှု နည်းလမ်း ရွေးပါ။': 'Choose a payment method.',
  'မှတ်ချက် ၅၀၀ လုံးထက် မကျော်ရပါ။': 'The note must be 500 characters or fewer.',
  'JPEG, PNG သို့မဟုတ် WebP ပုံသာ လက်ခံပါသည်။': 'Only JPEG, PNG or WebP images are accepted.',
  'မှာယူမှု မအောင်မြင်ပါ။ ခဏနေပြီး ထပ်မံကြိုးစားပါ။':
    'The order could not be created. Please try again shortly.',
  'လုံခြုံရေး စစ်ဆေးမှု မအောင်မြင်ပါ။ ထပ်မံကြိုးစားပါ။': 'Security check failed. Please try again.',
  'ကြိုးစားမှု များလွန်းနေပါသည်။ {minutes} မိနစ်ခန့် စောင့်ပြီးမှ ထပ်မံကြိုးစားပါ။':
    'Too many attempts. Please wait about {minutes} minutes and try again.',

  // ---------------------------------- confirmation
  'မှာယူမှု လက်ခံရရှိပါသည်': 'Order received',
  'ငွေလွှဲပြေစာကို အုပ်ချုပ်သူ စစ်ဆေးပြီးပါက အတည်ပြုချက် အီးမေးလ်ကို ပို့ပေးပါမည်။':
    'Once the administrator verifies your receipt, an approval email will be sent.',
  'အမှတ် ကူးယူရန်': 'Copy number',
  'ကူးယူပြီး': 'Copied',
  'ဤမှာယူမှုအမှတ်ကို သိမ်းထားပါ။ အခြေအနေ စစ်ဆေးရန် လိုအပ်ပါမည်။':
    'Keep this order number — you will need it to check status.',
  'အတည်ပြုချက် အီးမေးလ်ကို {email} သို့ ပို့ထားပါသည်။ အီးမေးလ် မတွေ့ပါက Spam/Junk ဖိုဒါကို စစ်ဆေးပါ။':
    'The confirmation email was sent to {email}. If you cannot find it, check your Spam/Junk folder.',
  'အုပ်ချုပ်သူ စစ်ဆေးနေသည်': 'Administrator is verifying',
  'ငွေလွှဲပြေစာနှင့် ငွေလွှဲမှုကို တိုက်ဆိုင်စစ်ဆေးပါသည်။ များသောအားဖြင့် ၂၄ နာရီအတွင်း ပြီးစီးပါသည်။':
    'We match your receipt against the transfer. This usually completes within 24 hours.',
  'အတည်ပြုချက် အီးမေးလ်': 'Approval email',
  'အတည်ပြုပြီးပါက လုံခြုံသော ဒေါင်းလုဒ်လင့်ကို အီးမေးလ်ဖြင့် ပို့ပါမည်။':
    'After approval, a secure download link is sent by email.',
  'ဒေါင်းလုဒ် ရယူပါ': 'Download the book',
  'လင့်ကို ဖွင့်ပြီး PDF ကို ဒေါင်းလုဒ်ရယူနိုင်ပါသည်။ လင့်သည် သင့်အတွက်သာ ဖြစ်ပါသည်။':
    'Open the link to download the PDF. The link is for you only.',
  'စာအုပ်များ ဆက်ကြည့်ရန်': 'Continue browsing',

  // ---------------------------------- check order
  'မှာယူမှု အခြေအနေ စစ်ဆေးရန်': 'Check your order',
  'မှာယူစဉ် ရရှိခဲ့သော မှာယူမှုအမှတ်နှင့် သုံးခဲ့သော အီးမေးလ်ကို ထည့်ပါ။ အတည်ပြုပြီးသား မှာယူမှုအတွက် ဒေါင်းလုဒ်လင့်အသစ်ကို ဤနေရာတွင် ရယူနိုင်ပါသည်။':
    'Enter the order number you received and the email you used. For an approved order, you can get a fresh download link here.',
  'မှာယူမှုအမှတ်': 'Order number',
  'ဥပမာ — MGB-7K2P-9QXF-4M3T': 'Example — MGB-7K2P-9QXF-4M3T',
  'မှာယူစဉ် သုံးခဲ့သော အီးမေးလ်': 'Email used at checkout',
  'မှာယူမှုအမှတ်နှင့် အီးမေးလ် နှစ်ခုလုံး ကိုက်ညီမှသာ အခြေအနေ ပြသပါမည်။':
    'Status is shown only when both the order number and email match.',
  'အခြေအနေ စစ်ဆေးမည်': 'Check status',
  'စစ်ဆေးနေသည်…': 'Checking…',
  'မှာယူမှုအမှတ်နှင့် အီးမေးလ် နှစ်ခုလုံး ဖြည့်ပါ။': 'Enter both the order number and email.',
  'သင့်မှာယူမှုကို အတည်ပြုပြီးပါပြီ။ အောက်ပါလင့်ဖြင့် စာအုပ်ကို ဒေါင်းလုဒ်ရယူနိုင်ပါသည်။ ဤလင့်အသစ်ကို ထုတ်ပေးလိုက်သဖြင့် ယခင်လင့်များ ပျက်ပြယ်သွားပါပြီ။':
    'Your order is approved. Use the link below to download the book. This new link replaces and revokes any earlier link.',
  'စာအုပ် ဒေါင်းလုဒ်ရယူရန်': 'Download the book',
  'လင့်ကို မမျှဝေပါနှင့်။ ဒီစာမျက်နှာကို ပြန်လည်စစ်ဆေးတိုင်း လင့်အသစ် ထွက်ပေါ်ပြီး ယခင်လင့် အလိုအလျောက် ပျက်ပြယ်သွားပါမည်။':
    'Do not share the link. Each time you check this page, a new link is issued and the previous one is revoked.',
  'ငွေလွှဲပြေစာကို အုပ်ချုပ်သူ စစ်ဆေးနေဆဲ ဖြစ်ပါသည်။ အတည်ပြုပြီးပါက အီးမေးလ်ဖြင့် အသိပေးပါမည်။':
    'The administrator is still verifying your receipt. You will be notified by email once approved.',
  'ဤမှာယူမှုကို အတည်ပြုနိုင်ခြင်း မရှိပါ။ အီးမေးလ်တွင် အကြောင်းပြချက် ပါဝင်ပါက ပြန်လည်စစ်ဆေးပြီး ဆက်သွယ်ပါ။':
    'This order could not be approved. If the email included a reason, review it and get in touch.',
  'စစ်ဆေးမှု ကြိုးစားသည့် အရေအတွက်ကို ကန့်သတ်ထားပါသည်။ မှာယူမှုအမှတ်နှင့် အီးမေးလ် မကိုက်ညီပါက တူညီသော အဖြေကိုသာ ပြသပါသည် — မည်သည့်အချက် မှားနေသည်ကို မဖော်ပြပါ။ ဖုန်းနံပါတ်၊ ပြေစာပုံနှင့် အတွင်းမှတ်ချက်များကို ဤစာမျက်နှာတွင် မပြသပါ။':
    'Lookup attempts are rate-limited. If the order number and email do not match, the same generic response is shown — we do not reveal which field is wrong. Phone numbers, receipts and internal notes are never shown here.',

  // ---------------------------------- download
  'ဒေါင်းလုဒ် ပြင်ဆင်နေသည်…': 'Preparing your download…',
  'လုံခြုံသော လင့်ကို စစ်ဆေးပြီး ဖိုင်ကို ရယူနေပါသည်။ ဤစာမျက်နှာကို မပိတ်ပါနှင့်။':
    'We are verifying the secure link and fetching your file. Please keep this page open.',
  'ဒေါင်းလုဒ် မအောင်မြင်ပါ': 'Download failed',
  'Order ပြန်စစ်ပြီး လင့်အသစ် ရယူရန်': 'Check order and get a new link',
  'ဒေါင်းလုဒ် စတင်ပါပြီ': 'Download started',
  '{filename} ကို ဒေါင်းလုဒ်ရယူနေပါသည်။ မရရှိပါက အောက်တွင် ထပ်မံကြိုးစားနိုင်ပါသည်။':
    'Downloading {filename}. If it did not arrive, try again below.',
  'ထပ်မံ ဒေါင်းလုဒ်ရယူရန်': 'Download again',
  'လင့်အသစ် ရယူရန်': 'Get a new link',
  'ဤဒေါင်းလုဒ်လင့်သည် မမှန်ကန်ပါ သို့မဟုတ် သက်တမ်းကုန်ဆုံးသွားပါပြီ။ မှာယူမှုကို ပြန်လည်စစ်ဆေး၍ လင့်အသစ် ရယူပါ။':
    'This download link is invalid or has expired. Check your order again to get a new link.',
  'ဤလင့်၏ သက်တမ်း ကုန်ဆုံးသွားပါပြီ။ လင့်အသစ် ရယူပါ။':
    'This link has expired. Please get a new one.',
  'ဒေါင်းလုဒ် အရေအတွက် ကန့်သတ်ချက် ပြည့်သွားပါပြီ။ အုပ်ချုပ်သူကို ဆက်သွယ်ပါ။':
    'The download limit has been reached. Please contact the administrator.',
  'ဒေါင်းလုဒ် ကြိုးစားမှု များလွန်းနေပါသည်။ ခဏစောင့်ပြီး ထပ်မံကြိုးစားပါ။':
    'Too many download attempts. Please wait and try again.',
  'ဖိုင်ကို ယာယီ ရယူ၍ မရပါ။ ခဏနေပြီး ထပ်မံကြိုးစားပါ။':
    'The file is temporarily unavailable. Please try again shortly.',
  'လင့်သည် မပြည့်စုံပါ။ မှာယူမှုကို ပြန်လည်စစ်ဆေးပါ။':
    'The link is incomplete. Please check your order again.',
  'ကွန်ရက် ချိတ်ဆက်မှု မအောင်မြင်ပါ။ ထပ်မံကြိုးစားပါ။':
    'Network error. Please try again.',

  // ---------------------------------- status
  'စောင့်ဆိုင်းနေသည်': 'Pending',
  'အတည်ပြုပြီး': 'Approved',
  'ပယ်ချပြီး': 'Rejected',

  // ---------------------------------- lookup errors
  'မှာယူမှုအမှတ်နှင့် အီးမေးလ် မကိုက်ညီပါ။ အချက်အလက်များကို ပြန်လည်စစ်ဆေးပါ။':
    'The order number and email do not match. Please check your details.',
};

export function translate(
  locale: Locale,
  text: string,
  vars?: Record<string, string | number>,
): string {
  let output = locale === 'en' ? EN[text] ?? text : text;
  if (vars) {
    for (const [key, value] of Object.entries(vars)) {
      output = output.replaceAll(`{${key}}`, String(value));
    }
  }
  return output;
}

/** Picks a localized database value, falling back to the Burmese column. */
export function pickLocalized(
  locale: Locale,
  my: string | null | undefined,
  en: string | null | undefined,
): string {
  if (locale === 'en' && en && en.trim()) return en;
  return my ?? '';
}
