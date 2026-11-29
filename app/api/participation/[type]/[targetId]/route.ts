import { getForm, submitRequest, hasSubmission, type ParticipationField } from "@/lib/repositories/participation.repository";
import { handleApiError, jsonOk, readJson } from "@/lib/api/http";
import { isCloudinaryParticipationUrl } from "@/lib/services/media.service";

type Params = { params: Promise<{type:string;targetId:string}> };
export async function GET(_: Request, {params}: Params) {
  try { const {type,targetId}=await params; if(type!=="event"&&type!=="exhibition") return jsonOk({message:"Invalid registration type."},404); const form=await getForm(type,targetId); if(!form||!form.enabled||form.target_status!=="PUBLISHED") return jsonOk({message:"Registration is not available."},404); return jsonOk(form); } catch(e) { return handleApiError(e); }
}
export async function POST(request: Request, {params}: Params) {
  try {
    const {type,targetId}=await params; const form=await getForm(type,targetId); if(!form||!form.enabled||form.target_status!=="PUBLISHED") return jsonOk({message:"Registration is not available."},404);
    const body=await readJson<{fullName?:string;email?:string;phone?:string;department?:string;answers?:Record<string,string>;transactionNumber?:string;photoUrls?:string[];videoUrls?:string[]}>(request);
    const fullName=body.fullName?.trim(), email=body.email?.trim().toLowerCase(), phone=body.phone?.trim(), department=body.department?.trim();
    if(!fullName||!email||!phone||!department||!/^\S+@\S+\.\S+$/.test(email)) return jsonOk({message:"Name, valid email, phone, and department are required."},422);
    const answers=body.answers??{}; for(const field of (form.fields as ParticipationField[])) if(field.required&&!String(answers[field.id]??"").trim()) return jsonOk({message:`${field.label} is required.`},422);
    if(form.is_paid&&!body.transactionNumber?.trim()) return jsonOk({message:"Enter your bKash transaction number to submit."},422);
    if(await hasSubmission(form.id,email)) return jsonOk({message:"A request with this email has already been submitted."},409);
    const photos=form.image_submissions_enabled?(body.photoUrls??[]).map(x=>String(x).trim()):[];
    const videos=form.video_submissions_enabled?(body.videoUrls??[]).map(x=>String(x).trim()):[];
    if(photos.length>10||photos.some(url=>!isCloudinaryParticipationUrl(url,"image"))) return jsonOk({message:"Upload up to 10 supported image files before submitting."},422);
    if(videos.length>10||videos.some(url=>!isCloudinaryParticipationUrl(url,"video"))) return jsonOk({message:"Upload up to 10 supported video files before submitting."},422);
    const submitted=await submitRequest(form.id,{full_name:fullName,email,phone,department,answers,transaction_number:form.is_paid?body.transactionNumber?.trim()||null:null,photo_urls:photos,video_urls:videos});
    if(!submitted) return jsonOk({message:"Unable to save participation request."},500);
    const {transaction_number: _privateTransactionNumber,...publicReceipt}=submitted;
    void _privateTransactionNumber;
    return jsonOk(publicReceipt,201);
  } catch(e) { return handleApiError(e); }
}
