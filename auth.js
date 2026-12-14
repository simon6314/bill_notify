// 存取密碼：第一次打開要輸入一次，之後記在這台裝置（跟「我的帳本」一樣）
// 用法：<script src="auth.js" data-key="存在瀏覽器的名稱"></script>
//       const data = await SiteAuth.call(token => 原本的 fetch，網址多帶 token);
(function () {
  const KEY = (document.currentScript && document.currentScript.dataset.key) || 'site_token';
  let pending = null;
  const get = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  const set = v => { try { localStorage.setItem(KEY, v); } catch (e) { /* 無痕模式：這次有效就好 */ } mem = v; };
  const clear = () => { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } mem = ''; };
  let mem = '';
  const token = () => get() || mem;

  function ask(msg) {
    if (pending) return pending;
    pending = new Promise(ok => {
      const wrap = document.createElement('div');
      wrap.setAttribute('role', 'dialog');
      wrap.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:20px;font-family:inherit';
      wrap.innerHTML = `<form style="background:#fff;color:#1c2633;border-radius:18px;padding:22px 20px;width:100%;max-width:340px;box-shadow:0 20px 50px rgba(0,0,0,.3)">
        <div style="font-size:30px;text-align:center">🔒</div>
        <h3 style="margin:6px 0 4px;text-align:center;font-size:18px">請輸入密碼</h3>
        <p style="margin:0 0 14px;text-align:center;color:#6b7280;font-size:13px">${msg || '輸入一次，這台裝置之後會記住'}</p>
        <input type="password" autocomplete="current-password" style="width:100%;box-sizing:border-box;font-size:16px;padding:11px 12px;border:1px solid #d1d5db;border-radius:10px;outline:none">
        <div style="display:flex;gap:8px;margin-top:14px">
          <button type="button" data-c style="flex:1;padding:10px;border-radius:10px;border:1px solid #d1d5db;background:#fff;font-size:15px">取消</button>
          <button type="submit" style="flex:1;padding:10px;border-radius:10px;border:0;background:#2563eb;color:#fff;font-size:15px;font-weight:700">確定</button>
        </div></form>`;
      document.body.appendChild(wrap);
      const input = wrap.querySelector('input');
      setTimeout(() => input.focus(), 50);
      const done = v => { wrap.remove(); ok(v); };
      wrap.querySelector('form').addEventListener('submit', e => { e.preventDefault(); done(input.value.trim()); });
      wrap.querySelector('[data-c]').addEventListener('click', () => done(''));
    }).finally(() => { pending = null; });
    return pending;
  }

  // 呼叫後端；回傳「需要密碼」就跳出輸入框，輸入後自動重試
  async function call(doFetch) {
    for (let i = 0; i < 4; i++) {
      const data = await doFetch(token());
      const err = data && (data.error || '');
      if (err === 'no_token') throw new Error('後端還沒設定密碼：請到 Apps Script「專案設定 → 指令碼屬性」新增 TOKEN');
      if (err !== 'unauthorized') return data;
      if (i > 0 || token()) clear();
      const v = await ask(i > 0 ? '密碼不對，請再輸入一次' : '');
      if (!v) throw new Error('需要密碼才能使用');
      set(v);
    }
    throw new Error('密碼錯誤');
  }
  window.SiteAuth = { call, ask, get: token, set, clear };
})();
