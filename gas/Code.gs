/**
 * Wako's Music Holiday Vol.12 オーディション申込フォーム → メール送信
 * Google Apps Script（ウェブアプリ）として公開して使います。
 * 手順は「メール送信の設定手順.txt」を参照してください。
 */

// 申込内容を受け取るアドレス
var RECIPIENTS = ['nakayama@mie-edu.net', 'kazuyosi@e-net.or.jp'];

// 申込者へ受付確認メールを送る（送らない場合は false）
var SEND_CONFIRMATION = true;

// 記録用スプレッドシートのID（使わない場合は空のまま）
var SHEET_ID = '';

var FROM_NAME = 'ワコーズミュージックホリデイ実行委員会';
var OFFICE = 'ワコーズミュージックホリデイ実行委員会 コンサート事務局\nTEL＆FAX 0595-66-1608';

function doGet() {
  return ContentService.createTextOutput('WMH12 audition form endpoint: OK');
}

function doPost(e) {
  try {
    var p = (e && e.parameter) || {};
    // スパム対策：見えない入力欄に値があれば、送信せずに成功扱いで終了
    if (p.website) return json_({ ok: true });

    var v = function (k, max) { return String(p[k] || '').trim().slice(0, max || 200); };
    var d = {
      lang: v('lang', 10), date: v('date', 40), inst: v('inst', 40), part: v('part', 40),
      name: v('name', 80), kana: v('kana', 80), aff: v('aff', 200),
      minor: v('minor', 3) === 'yes', guard: v('guard', 80), consent: v('consent', 3) === 'yes',
      zip: v('zip', 20), tel: v('tel', 40), addr: v('addr', 300), mail: v('mail', 254)
    };
    var missing = ['inst', 'name', 'aff', 'zip', 'tel', 'addr', 'mail'].filter(function (k) { return !d[k]; });
    if (d.minor && (!d.guard || !d.consent)) missing.push('guard');
    if (missing.length) return json_({ ok: false, error: 'missing:' + missing.join(',') });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.mail)) return json_({ ok: false, error: 'mail' });

    var received = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm');
    var lines = [
      '【オーディション申込】Wako’s Music Holiday Concert Vol.12 国際交流コンサート',
      '',
      '受付日時：' + received,
      '応募楽器：' + d.inst + (d.part ? '（希望パート：' + d.part + '）' : ''),
      '氏名　　：' + d.name + (d.kana ? '（' + d.kana + '）' : ''),
      '所属・学校・学年：' + d.aff,
      '未成年　：' + (d.minor ? 'はい（保護者氏名：' + d.guard + '／保護者の同意：' + (d.consent ? 'あり' : 'なし') + '）' : 'いいえ'),
      '住所　　：〒' + d.zip + ' ' + d.addr,
      '電話番号：' + d.tel,
      'メール　：' + d.mail,
      '表示言語：' + (d.lang || 'ja')
    ];
    var body = lines.join('\n');

    MailApp.sendEmail({
      to: RECIPIENTS.join(','),
      replyTo: d.mail,
      name: FROM_NAME,
      subject: '【WMH12 オーディション申込】' + d.inst + '　' + d.name,
      body: body + '\n\n※このメールに返信すると、申込者に届きます。'
    });

    if (SEND_CONFIRMATION) {
      MailApp.sendEmail({
        to: d.mail,
        replyTo: RECIPIENTS[0],
        name: FROM_NAME,
        subject: '【受付確認】国際交流コンサート Vol.12 オーディションのお申し込み',
        body: d.name + ' 様\n\n' +
          'オーディションへのお申し込みを受け付けました。ありがとうございます。\n' +
          '当日の詳細は、締め切り（2027年1月12日）後にお知らせします。\n\n' +
          '―― お申し込み内容 ――\n' + lines.slice(3).join('\n') + '\n\n' +
          'オーディション：2027年1月23日（土）13:30〜16:30　ベルウイング武道交流館\n' +
          '受験料：中高生 500円／一般 1,500円（当日ご持参ください）\n\n' +
          '内容の訂正やお問い合わせは、下記までご連絡ください。\n' + OFFICE + '\n\n' +
          '※このメールは送信専用フォームから自動送信しています。お心当たりのない場合は破棄してください。'
      });
    }

    if (SHEET_ID) {
      var sh = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
      if (sh.getLastRow() === 0) sh.appendRow(['受付日時', '楽器', 'パート', '氏名', 'ふりがな', '所属', '未成年', '保護者', '郵便番号', '住所', '電話', 'メール', '言語']);
      sh.appendRow([received, d.inst, d.part, d.name, d.kana, d.aff, d.minor ? 'はい' : '', d.guard, d.zip, d.addr, d.tel, d.mail, d.lang]);
    }

    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// 権限の承認と動作確認用：エディタでこの関数を選んで「実行」すると、テスト申込が届きます
function testSend() {
  var res = doPost({ parameter: {
    lang: 'ja', inst: 'B♭Cl.', part: '2nd', name: 'テスト 太郎', kana: 'てすと たろう',
    aff: 'テスト送信', minor: 'no', zip: '518-0000', tel: '0595-00-0000',
    addr: '三重県名張市（テスト）', mail: RECIPIENTS[0]
  } });
  console.log(res.getContent());
}
