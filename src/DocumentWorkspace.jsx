import { useRef, useState } from "react";
import { FileText, Upload, LoaderCircle, Copy, Check, Trash2, ShieldCheck, ArrowLeft, ArrowRight } from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "https://onlineearninghub-ai.onrender.com").replace(/\\/+$/, "");
const COPY = {
  en: { eyebrow:"TEMPORARY FILE WORKSPACE", title:"Work with your documents", desc:"Extract readable text from PDF, Word, TXT and Markdown files. More file tools are being developed.", choose:"Choose a file", drop:"Select a document from your phone or computer", supported:"PDF · DOCX · TXT · MD · Maximum 4 MB", process:"Extract text", processing:"Processing securely…", result:"Extracted text", empty:"No document processed yet", privacy:"Temporary processing only", privacyText:"Files are processed in memory. They are not saved to the server or sent to an AI provider. Clear the result when finished.", use:"Use in Write tool", copy:"Copy text", copied:"Copied", clear:"Clear", back:"Back to workspace", failed:"Could not process this file", fileTooLarge:"The file is larger than 4 MB.", unsupported:"Choose a PDF, DOCX, TXT or MD file.", noText:"No readable text was found.", footer:"Scanned PDFs need OCR; OCR is not enabled yet." },
  om: { eyebrow:"IDDOO FAAYILII YEROO GABAABAA", title:"Faayilii kee irratti hojjedhu", desc:"Barruu PDF, Word, TXT fi Markdown keessaa baasuu dandeessa. Meeshaaleen biroo qophaa'aa jiru.", choose:"Faayilii filadhu", drop:"Bilbila ykn kompiitara irraa filadhu", supported:"PDF · DOCX · TXT · MD · Hangii 4 MB", process:"Barruu baasi", processing:"Nageenyaan hojjetamaa jira…", result:"Barruu baafame", empty:"Faayiliin hin hojjetamne", privacy:"Hojii yeroo gabaabaa qofa", privacyText:"Faayiliin memory keessatti qofa hojjetama. Server irratti hin kuufamu, AI provider biraattis hin ergamu. Erga xumurtee qulqulleessi.", use:"Meeshaa Barreessuu keessatti fayyadami", copy:"Barruu koppii godhi", copied:"Koppii gale", clear:"Qulqulleessi", back:"Gara iddoo hojii deebi'i", failed:"Faayilii hojjechuun hin danda'amne", fileTooLarge:"Faayiliin 4 MB caala.", unsupported:"PDF, DOCX, TXT ykn MD filadhu.", noText:"Barruun dubbifamuu danda'u hin argamne.", footer:"PDF suuraa/scanned ta'eef OCR barbaachisa; amma hin dabalamin." },
  am: { eyebrow:"ጊዜያዊ የፋይል ሥራ ቦታ", title:"በሰነዶችዎ ላይ ይስሩ", desc:"ከPDF፣ Word፣ TXT እና Markdown ውስጥ ሊነበብ የሚችል ጽሑፍ ያውጡ።", choose:"ፋይል ይምረጡ", drop:"ከስልክዎ ወይም ከኮምፒውተርዎ ይምረጡ", supported:"PDF · DOCX · TXT · MD · ከፍተኛው 4 MB", process:"ጽሑፍ አውጣ", processing:"በደህንነት በማቀናበር ላይ…", result:"የወጣ ጽሑፍ", empty:"ምንም ሰነድ አልተሰራም", privacy:"ጊዜያዊ ማቀናበር ብቻ", privacyText:"ፋይሎች በmemory ውስጥ ብቻ ይሰራሉ። በserver ላይ አይቀመጡም።", use:"በመጻፊያ መሣሪያ ይጠቀሙ", copy:"ጽሑፍ ቅዳ", copied:"ተቀድቷል", clear:"አጽዳ", back:"ወደ ሥራ ቦታ ተመለስ", failed:"ፋይሉን ማቀናበር አልተቻለም", fileTooLarge:"ፋይሉ ከ4 MB በላይ ነው።", unsupported:"PDF፣ DOCX፣ TXT ወይም MD ይምረጡ።", noText:"ሊነበብ የሚችል ጽሑፍ አልተገኘም።", footer:"Scanned PDF ለOCR ይፈልጋል፤ አሁን አልተካተተም።" }
};

export default function DocumentWorkspace({ language = "en", onUseText, onBack }) {
  const t = COPY[language] || COPY.en;
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [output, setOutput] = useState("");
  const [copied, setCopied] = useState(false);
  const [meta, setMeta] = useState(null);

  const chooseFile = (candidate) => {
    if (!candidate) return;
    setError(""); setOutput(""); setMeta(null); setCopied(false);
    const extension = candidate.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx", "txt", "md"].includes(extension)) { setFile(null); setError(t.unsupported); return; }
    if (candidate.size > 4 * 1024 * 1024) { setFile(null); setError(t.fileTooLarge); return; }
    setFile(candidate);
  };

  const process = async (event) => {
    event.preventDefault();
    if (!file || busy) return;
    setBusy(true); setError(""); setOutput(""); setMeta(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch(`${API_BASE}/files/extract`, { method: "POST", body: form, headers: { Accept: "application/json" }, cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || t.failed);
      if (!data.text?.trim()) throw new Error(t.noText);
      setOutput(data.text);
      setMeta({ name: data.filename, format: data.format, chars: data.character_count, pages: data.page_count, truncated: data.truncated });
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
    } catch (err) {
      setError(err instanceof TypeError ? "Service unavailable. The new file workspace is not live yet; try again after deployment." : (err.message || t.failed));
    } finally { setBusy(false); }
  };

  const clear = () => { setFile(null); setOutput(""); setMeta(null); setError(""); if (inputRef.current) inputRef.current.value = ""; };

  const copy = async () => {
    try { await navigator.clipboard.writeText(output); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }
    catch { setError("Clipboard unavailable. Select and copy the text manually."); }
  };

  return <section className="document-workspace">
    <button type="button" className="secondary-btn document-back" onClick={onBack}><ArrowLeft size={15}/> {t.back}</button>
    <div className="document-hero"><span className="document-eyebrow"><FileText size={14}/> {t.eyebrow}</span><h1>{t.title}</h1><p>{t.desc}</p></div>
    <div className="document-grid">
      <form className="document-upload-card" onSubmit={process}>
        <div className="document-icon"><Upload size={23}/></div>
        <h2>{t.choose}</h2><p>{t.drop}</p>
        <input ref={inputRef} type="file" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown" onChange={e => chooseFile(e.target.files?.[0])} aria-label={t.choose}/>
        <small>{t.supported}</small>
        {file && <div className="document-selected"><FileText size={16}/><span>{file.name}</span><button type="button" onClick={clear} aria-label={t.clear}><Trash2 size={14}/></button></div>}
        <button className="generate-btn document-process" type="submit" disabled={!file || busy}>{busy ? <><LoaderCircle size={16} className="spin"/> {t.processing}</> : <><Upload size={16}/> {t.process} <ArrowRight size={15}/></>}</button>
        {error && <p className="document-error" role="alert">{error}</p>}
      </form>
      <aside className="document-privacy"><ShieldCheck size={22}/><h3>{t.privacy}</h3><p>{t.privacyText}</p><div>{t.footer}</div></aside>
    </div>
    <section className="document-result">
      <div className="document-result-head"><div><span>{t.result}</span>{meta && <small>{meta.name} · {meta.chars.toLocaleString()} characters{meta.pages ? ` · ${meta.pages} pages` : ""}{meta.truncated ? " · truncated" : ""}</small>}</div>
        {output && <div className="document-actions"><button type="button" className="copy-btn" onClick={copy}>{copied ? <Check size={14}/> : <Copy size={14}/>} {copied ? t.copied : t.copy}</button><button type="button" className="secondary-btn" onClick={clear}><Trash2 size={14}/> {t.clear}</button></div>}
      </div>
      {output ? <><textarea className="document-output" readOnly value={output} aria-label={t.result}/><button type="button" className="secondary-btn document-use" onClick={() => onUseText(output)}>{t.use} <ArrowRight size={14}/></button></> : <div className="document-empty"><FileText size={24}/><p>{t.empty}</p></div>}
    </section>
  </section>;
}
