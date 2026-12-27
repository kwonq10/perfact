// 開始価格の期限を過ぎたら <html> に launch-ended を付け、CSS で通常価格の表示へ切り替える。
// 表示専用。請求額は server の LAUNCH_END_AT（functions/api/_lib/billing-config.js）が決める。同じ値にすること。
if (Date.now() >= Date.parse('2027-03-31T15:00:00.000Z')) {
  document.documentElement.classList.add('launch-ended');
}
