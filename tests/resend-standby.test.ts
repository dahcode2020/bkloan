import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';
import {inspectResendEnvironment, DEFAULT_RESEND_FROM, DEFAULT_RESEND_REPLY_TO} from '../lib/communications/settings.mjs';
import {checkMailConfig} from '../scripts/mail/check-config.mjs';

const fixture={RESEND_API_KEY:'re_offline_fixture_not_real',CLIENT_SITE_URL:'https://portal.example.test'};

test('Resend en attente : expéditeur officiel préparé, aucune activation implicite',()=>{
  assert.equal(DEFAULT_RESEND_FROM,'contact@helvetiaflow.com');assert.equal(DEFAULT_RESEND_REPLY_TO,DEFAULT_RESEND_FROM);
  const missing=inspectResendEnvironment({});assert.equal(missing.config,null);assert.equal(missing.report.standby,true);assert.equal(missing.report.emailSent,false);
  const ready=inspectResendEnvironment(fixture);assert.equal(ready.config?.from,DEFAULT_RESEND_FROM);assert.equal(ready.config?.replyTo,DEFAULT_RESEND_REPLY_TO);
  assert.equal(ready.report.configurationComplete,true);assert.equal(ready.report.sendingOptIn,false);assert.equal(ready.report.providerVerified,false);assert.equal(ready.report.dnsVerified,false);
  assert.equal(inspectResendEnvironment({...fixture,RESEND_DELIVERY_ENABLED:'false'}).report.standby,true);
  assert.equal(inspectResendEnvironment({...fixture,RESEND_DELIVERY_ENABLED:'true'}).report.sendingOptIn,true);
});

test('Resend : clés/adresses invalides, fuite navigateur et origine non canonique verrouillent la configuration',()=>{
  const invalid:Record<string,string>[]=[{RESEND_API_KEY:''},{RESEND_API_KEY:'not-a-key'},{RESEND_FROM_EMAIL:''},{RESEND_FROM_EMAIL:'HelvetiaFlow <contact@helvetiaflow.com>'},{RESEND_REPLY_TO_EMAIL:'bad\r\nBcc: other@example.test'},{CLIENT_SITE_URL:'http://portal.example.test'},{CLIENT_SITE_URL:'https://portal.example.test/path'},{CLIENT_SITE_URL:'https://u:p@portal.example.test'},{RESEND_DELIVERY_ENABLED:'yes'},{NEXT_PUBLIC_MAIL_KEY:fixture.RESEND_API_KEY},{VITE_MAIL_KEY:'re_other_private_fixture'}];
  for(const value of invalid)assert.equal(inspectResendEnvironment({...fixture,...value}).config,null,JSON.stringify(Object.keys(value)));
  assert.equal(inspectResendEnvironment({...fixture,RESEND_FROM_EMAIL:'notify@example.test',RESEND_REPLY_TO_EMAIL:''}).config?.replyTo,undefined);
});

test('diagnostic Resend : hors ligne, valeurs privées absentes et CLI sans envoi',async()=>{
  const report=checkMailConfig(fixture);assert.equal(report.configurationComplete,true);
  for(const value of [...Object.values(fixture),DEFAULT_RESEND_FROM])assert.ok(!JSON.stringify(report).includes(value));
  const env={...process.env};for(const key of Object.keys(env))if(/^(RESEND_|CLIENT_SITE_URL|NEXT_PUBLIC_|VITE_)/.test(key))delete env[key];
  const {stdout}=await promisify(execFile)(process.execPath,['scripts/mail/check-config.mjs'],{env:{...env,...fixture}});
  assert.match(stdout,/"standby": true/);assert.match(stdout,/"providerVerified": false/);assert.doesNotMatch(stdout,/re_offline_fixture_not_real|portal.example.test|contact@helvetiaflow.com/);
});

test('configuration serveur : une clé ajoutée ne démarre pas les envois',async()=>{
  const code=`
    const mod=await import('./lib/communications/config.ts');const m=mod.default||mod;
    for(const key of Object.keys(process.env))if(/^(RESEND_|CLIENT_SITE_URL|NEXT_PUBLIC_|VITE_)/.test(key))delete process.env[key];
    Object.assign(process.env,${JSON.stringify(fixture)});
    globalThis.fetch=()=>{throw new Error('No provider call permitted');};
    const status=m.communicationsStatus(),verification=m.verificationStatus();
    console.log(JSON.stringify({configured:!!m.getMailConfig(),enabled:m.mailEnabled(),status,kyc:verification.kyc_ready}));
  `;
  const {stdout}=await promisify(execFile)(process.execPath,['--conditions=react-server','--import','tsx','--input-type=module','-e',code]);
  const result=JSON.parse(stdout);assert.equal(result.configured,true);assert.equal(result.enabled,false);assert.equal(result.status.email_configured,true);assert.equal(result.status.email_enabled,false);assert.equal(result.status.documents_ready,false);assert.equal(result.kyc,false);
});

test('dispatcher désactivé : aucune file revendiquée, aucun appel au transport ou à la base',async()=>{
  let calls=0;
  const module={exports:{} as {dispatchNotificationEmails:()=>Promise<unknown>}};
  const code=ts.transpileModule(readFileSync('lib/communications/dispatcher.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const forbidden=()=>{calls++;throw new Error('Standby must not touch provider or database');};
  runInNewContext(code,{module,exports:module.exports,require:(name:string)=>{
    if(name==='server-only')return {};
    if(name==='./config')return {mailEnabled:()=>false,getMailConfig:forbidden};
    if(name==='@/lib/platform-admin/bridge')return {createPlatformService:forbidden};
    if(name==='./transport')return {sendResend:forbidden};
    if(name==='./model')return {};
    throw new Error('Unexpected module');
  }});
  assert.equal(await module.exports.dispatchNotificationEmails(),null);assert.equal(calls,0);
});

test('profil de déploiement : Resend prêt à renseigner, pièces jointes et KYC restent fermés',()=>{
  const template=readFileSync('.env.example','utf8');
  for(const line of ['RESEND_API_KEY=','RESEND_FROM_EMAIL=contact@helvetiaflow.com','RESEND_REPLY_TO_EMAIL=contact@helvetiaflow.com','RESEND_DELIVERY_ENABLED=false','DOCUMENTS_UPLOAD_ENABLED=false','CLIENT_KYC_UPLOAD_ENABLED=false'])assert.ok(template.split('\n').includes(line),line);
});
