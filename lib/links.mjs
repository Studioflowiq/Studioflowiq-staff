export const ORIGIN='https://vayhaven.com';
export const SUPPORT_EMAIL='';
export function accountURL(variant){
 if(!['management','guest','vendor'].includes(variant))return null;
 const target=new URL('/',ORIGIN);
 target.searchParams.set('app',variant==='management'?'manager':variant);
 if(variant!=='management')target.searchParams.set('portal',variant);
 target.searchParams.set('view','My account');
 return target.href;
}
export function operationalNotificationURL(data,variant){
 if(data?.vayhavenNotifications!==true||!['management','guest','vendor'].includes(variant))return null;
 const target=new URL('/',ORIGIN);target.searchParams.set('app',variant==='management'?'manager':variant);
 if(variant!=='management')target.searchParams.set('portal',variant);
 target.searchParams.set('notifications','1');
 if(typeof data.notificationId==='string'&&/^[a-zA-Z0-9_-]{1,240}$/.test(data.notificationId))target.searchParams.set('notification',data.notificationId);
 return target.href;
}
export function activationURL(raw,variant){
 try {const u=new URL(raw.trim()); const h=new URLSearchParams(u.hash.slice(1));
 if(u.origin!==ORIGIN||u.pathname!=='/'||u.username||u.password||!['invite','reset'].some(k=>h.get(k)))return null;
 if(variant){if(!['management','guest','vendor'].includes(variant))return null;u.searchParams.set('app',variant==='management'?'manager':variant);if(variant!=='management')u.searchParams.set('portal',variant);u.searchParams.delete('viewAs');}
 return u.href;}catch{return null;}
}
// Only explicit user taps reach this path. Automatic redirects retain the narrow allowlist below.
export function userLink(raw){
 try{const u=new URL(raw);if(u.username||u.password)return null;
 if(u.protocol==='https:'&&u.origin!==ORIGIN)return u.href;
 if(u.protocol==='tel:'&&/^\+?[\d(). -]{3,30}$/.test(u.pathname))return u.href;
 if(u.protocol==='mailto:'&&/^[^\s<>@]+@[^\s<>@]+$/.test(u.pathname)&&!/[\r\n]|%0[ad]/i.test(raw))return u.href;
 return null;}catch{return null;}
}
export function navigationKind(raw){
 try {const u=new URL(raw);if(u.origin===ORIGIN&&!u.username&&!u.password){
 if(u.pathname==='/api/software-billing'||u.pathname.startsWith('/api/software-billing/'))return 'blocked';
 return 'internal';}
 if(u.protocol==='https:'&&!u.username&&!u.password&&['checkout.stripe.com','connect.stripe.com','square.link','checkout.square.site','connect.squareup.com','apps.docusign.com','account.docusign.com'].includes(u.hostname))return 'external';
 return 'blocked';}catch{return 'blocked';}
}

export function allowPaymentFrame(raw,isTopFrame){
 if(isTopFrame!==false)return false;
 try{const u=new URL(raw);return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&['web.squarecdn.com','sandbox.web.squarecdn.com','pci-connect.squareup.com','pci-connect.squareupsandbox.com'].includes(u.hostname);}catch{return false;}
}
