import 'server-only';
export function getTrackingSecret(){const value=process.env.WITHDRAWAL_CODE_SECRET||'';return value.length>=32?value:null;}
export function trackingReady(){return process.env.WITHDRAWAL_TRACKING_ENABLED==='true'&&!!getTrackingSecret();}
