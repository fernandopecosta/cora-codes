import { providerAuthReturnUrl } from "@t3tools/shared/providerAuthReturnUrl";

export const codexAuthReturnUrl = providerAuthReturnUrl;

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/gu,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!,
  );

const CORA_MARK_SVG =
  '<svg width="20" height="20" viewBox="12 12 104 104" fill="currentColor" aria-hidden="true">' +
  '<ellipse cx="89.01" cy="64" rx="22.74" ry="7.49"/>' +
  '<ellipse cx="89.01" cy="64" rx="22.74" ry="7.49" transform="rotate(30 64 64)"/>' +
  '<ellipse cx="89.01" cy="64" rx="22.74" ry="7.49" transform="rotate(60 64 64)"/>' +
  '<ellipse cx="89.01" cy="64" rx="22.74" ry="7.49" transform="rotate(90 64 64)"/>' +
  '<ellipse cx="89.01" cy="64" rx="22.74" ry="7.49" transform="rotate(120 64 64)"/>' +
  '<ellipse cx="89.01" cy="64" rx="22.74" ry="7.49" transform="rotate(150 64 64)"/>' +
  '<ellipse cx="89.01" cy="64" rx="22.74" ry="7.49" transform="rotate(180 64 64)"/>' +
  '<ellipse cx="89.01" cy="64" rx="22.74" ry="7.49" transform="rotate(210 64 64)"/>' +
  '<ellipse cx="89.01" cy="64" rx="22.74" ry="7.49" transform="rotate(240 64 64)"/>' +
  '<ellipse cx="89.01" cy="64" rx="22.74" ry="7.49" transform="rotate(270 64 64)"/>' +
  '<rect x="74.07" y="24.05" width="9.95" height="9.95"/>' +
  '<rect x="99.14" y="19.03" width="4.88" height="4.88"/>' +
  '<rect x="89.04" y="34.03" width="12.49" height="12.49"/>' +
  '<rect x="106.63" y="46.51" width="4.89" height="4.89"/>' +
  '<rect x="76.57" y="46.42" width="9.75" height="9.75"/>' +
  "</svg>";

export function codexAuthCallbackPage(
  success: boolean,
  returnUrl: string | undefined,
  nonce: string,
) {
  const destination = codexAuthReturnUrl(returnUrl);
  const title = success ? "You're signed in" : "Sign-in couldn't finish";
  const description = success
    ? destination
      ? "Returning to Cora Codes. You're ready to continue."
      : "Return to Cora Codes to continue. You can close this tab."
    : "Return to Cora Codes and try signing in again.";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark"><title>${escapeHtml(title)} · Cora Codes</title>
${success && destination ? `<meta http-equiv="refresh" content="1;url=${escapeHtml(destination)}">` : ""}
<style>
:root{font-family:ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#2f2526;background:#fcf8f3;color-scheme:light dark}
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:24px}
main{width:100%;max-width:440px;background:#fffdfa;border:1px solid #e7dfd5;border-radius:20px;padding:32px;box-shadow:0 12px 40px #183c4110}
.brand{display:flex;align-items:center;gap:8px;font-size:18px;letter-spacing:-.5px;margin-bottom:36px;color:#6c6061}.brand svg{color:#183c41;flex:none}.brand strong{color:#2f2526}
.status{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:${success ? "#ecfdf5" : "#fef2f2"};color:${success ? "#059669" : "#dc2626"};margin-bottom:20px}
h1{font-size:24px;font-weight:600;letter-spacing:-.7px;line-height:1.25;margin:0 0 12px}p{font-size:15px;line-height:1.6;color:#6c6061;margin:0}
a{display:inline-flex;align-items:center;justify-content:center;margin-top:28px;padding:10px 16px;border-radius:8px;background:#183c41;color:#fcf8f3;font-size:14px;font-weight:500;text-decoration:none}a:focus-visible{outline:3px solid #5299a3;outline-offset:3px}
@media(prefers-color-scheme:dark){:root{color:#fcf8f3;background:#1a1415}main{background:#231b1c;border-color:#3a2f30;box-shadow:0 12px 40px #0004}.brand,p{color:#b7a9aa}.brand svg{color:#fcf8f3}.brand strong{color:#fcf8f3}a{background:#5299a3;color:#1a1415}.status{background:${success ? "#064e3b" : "#450a0a"};color:${success ? "#34d399" : "#f87171"}}}
</style></head><body><main><div class="brand">${CORA_MARK_SVG}<span><strong>Cora</strong> Codes</span></div>
<div class="status" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${success ? '<path d="m5 12 4 4L19 6"/>' : '<path d="m6 6 12 12M6 18 18 6"/>'}</svg></div>
<h1>${escapeHtml(title)}</h1><p>${description}</p>
${destination ? `<a href="${escapeHtml(destination)}">Return to Cora Codes</a>` : ""}
</main><script nonce="${escapeHtml(nonce)}">history.replaceState(null,"","/auth/callback");</script></body></html>`;
}
