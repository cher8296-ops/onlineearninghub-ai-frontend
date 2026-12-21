import { useRef, useState } from "react";
import { FileText, Upload, LoaderCircle, Copy, Check, Trash2, ShieldCheck, ArrowLeft, ArrowRight, Sheet } from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "https://onlineearninghub-ai.onrender.com").replace(/\\/+$/, "");
const COPY = {
  en: { eyebrow:"TEMPORARY FILE WORKSPACE", title:"Work with your files", desc:"Extract readable text from documents or preview spreadsheet data. Processing is temporary.", choose:"Choose a file", drop:"Select a file from your phone or computer", docs:"Documents", sheets:"Spreadsheets", supportedDocs:"PDF · DOCX · TXT · MD · Maximum 4 MB", supportedSheets:"CSV · XLSX · Maximum 4 MB", process:"Process file", processing:"Processing securely…", result:"Extracted text", preview:"Spreadsheet preview", empty:"No file processed yet", privacy:"Temporary processing only", privacyText:"Files are processed for this request only. They are not saved to the server or sent to an AI provider.", use:"Use text in Write", copy:"Copy text", copied:"Copied", clear:"Clear", back:"Back to workspace", failed:"Could not process this file", tooLarge:"The file is larger than 4 MB.", unsupported:"Choose a supported file type.", noText:"No readable text was found.", footer:"Scanned PDFs need OCR; OCR is not enabled yet.", rows:"rows", columns:"columns", sheet:"Sheet" },
  om: { eyebrow:"IDDOO FAAYILII YEROO GABAABAA", title:"Faayilii kee irratti hojjedhu", desc:"Barruu galmee keessaa baasi ykn daataa spreadsheet ilaali. Hojii kun yeroo gaafii kana qofaaf raawwatama.", choose:"Faayilii filadhu", drop:"Bilbila ykn kompiitara irraa filadhu", docs:"Galmeewwan", sheets:"Spreadsheet", supportedDocs:"PDF · DOCX · TXT · MD · Hangii 4 MB", supportedSheets:"CSV · XLSX · Hangii 4 MB", process:"Faayilii hojjedhu", processing:"Nageenyaan hojjetamaa jira…", result:"Barruu baafame", preview:"Daataa spreadsheet", empty:"Faayiliin hin hojjetamne", privacy:"Hojii yeroo gabaabaa qofa", privacyText:"Faayiliin gaafii kanaaf qofa hojjetama. Server irratti hin kuufamu, AI provider biraattis hin ergamu.", use:"Barreessuu keessatti fayyadami", copy:"Barruu koppii godhi", copied:"Koppii gale", clear:"Qulqulleessi", back:"Gara iddoo hojii deebi'i", failed:"Faayilii hojjechuun hin danda'amne", tooLarge:"Faayiliin 4 MB caala.", unsupported:"Gosa faayilii deeggaramu filadhu.", noText:"Barruun dubbifamuu danda'u hin argamne.", footer:"PDF suuraa/scanned ta'eef OCR barbaachisa; amma hin dabalamin.", rows:"tarree", columns:"tarjaa", sheet:"Sheet" },
  am: { eyebrow:"ጊዜያዊ የፋይል ሥራ ቦታ", title:"በፋይሎችዎ ላይ ይስሩ", desc:"ከሰነዶች ጽሑፍ ያውጡ ወይም የስፕሬድሺት ውሂብን ይመልከቱ።", choose:"ፋይል ይምረጡ", drop:"ከስልክዎ ወይም ከኮምፒውተርዎ ይምረጡ", docs:"ሰነዶች", sheets:"ስፕሬድሺቶች", supportedDocs:"PDF · DOCX · TXT · MD · ከፍተኛው 4 MB", supportedSheets:"CSV · XLSX · ከፍተኛው 4 MB", process:"ፋይል አስኬድ", processing:"በደህንነት በማቀናበር ላይ…", result:"የወጣ ጽሑፍ", preview:"የስፕሬድሺት ቅድመ እይታ", empty:"ምንም ፋይል አልተሰራም", privacy:"ጊዜያዊ ማቀናበር ብቻ", privacyText:"ፋይሎች ለዚህ ጥያቄ ብቻ ይሰራሉ፤ በሰርቨር ላይ አይቀመጡም።", use:"በመጻፊያ መሣሪያ ይጠቀሙ", copy:"ጽሑፍ ቅዳ", copied:"ተቀድቷል", clear:"አጽዳ", back:"ወደ ሥራ ቦታ ተመለስ", failed:"ፋይሉን ማቀናበር አልተቻለም", tooLarge:"ፋይሉ ከ4 MB በላይ ነው።", unsupported:"የሚደገፍ የፋይል አይነት ይምረጡ።", noText:"ሊነበብ የሚችል ጽሑፍ አልተገኘም።", footer:"Scanned PDF ለOCR ይፈልጋል፤ አሁን አልተካተተም።", rows:"ረድፎች", columns:"አምዶች", sheet:"ሉህ" }
};

export default function DocumentWorkspace({ language = "en", onUseText, onBack }) {
  const t = COPY[language] || COPY.en;
  const inputRef = useRef(null);
  const [mode, setMode] = useState("document");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [output, setOutput] = useState("");
  const [sheets, setSheets] = useState([]);
  const [copied, setCopied] = useState(false);
  const [meta, setMeta] = useState(null);

  const clear = () => {
    setFile(null); setOutput(""); setSheets([]); setMeta(null); setError(""); setCopied(false);
    if (inputRef.current) inputRef.current.value = "";
  };
  const chooseFile = (candidate) => {
    if (!candidate) return;
    clear();
    const extension = candidate.name.split(".").pop()?.toLowerCase();
    const allowed = mode === "document" ? ["pdf", "docx", "txt", "md"] : ["csv", "xlsx"];
    if (!allowed.includes(extension)) { setError(t.unsupported); return; }
    if (candidate.size > 4 * 1024 * 1024) { setError(t.tooLarge); return; }
    setFile(candidate);
  };
  const process = async (event) => {
    event.preventDefault();
    if (!file || busy) return;
    setBusy(true); setError(""); setOutput(""); setSheets([]); setMeta(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const endpoint = mode === "document" ? "/files/extract" : "/files/spreadsheet";
      const response = await fetch(`${API_BASE}${endpoint}`, { method:"POST", body:form, headers:{Accept:"application/json"}, cache:"no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || t.failed);
      if (mode === "document") {
        if (!data.text?.trim()) throw new Error(t.noText);
        setOutput(data.text);
        setMeta({ name:data.filename, format:data.format, chars:data.character_count, pages:data.page_count, truncated:data.truncated });
      } else {
        if (!Array.isArray(data.sheets) || !data.sheets.length) throw new Error(t.failed);
        setSheets(data.sheets);
        setMeta({ name:data.filename, format:data.format });
      }
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
    } catch (err) {
      setError(err instanceof TypeError ? "Service unavailable. The file workspace may not be deployed yet; try again later." : (err.message || t.failed));
    } finally { setBusy(false); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(output); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }
    catch { setError("Clipboard unavailable. Select and copy the text manually."); }
  };

  return <section className="document-workspace">
    <button type="button" className="secondary-btn document-back" onClick={onBack}><ArrowLeft size={15}/> {t.back}</button>
    <div className="document-hero"><span className="document-eyebrow"><FileText size={14}/> {t.eyebrow}</span><h1>{t.title}</h1><p>{t.desc}</p></div>
    <div className="document-mode-tabs" role="group" aria-label="File type">
      <button type="button" aria-pressed={mode === "document"} className={mode === "document" ? "active" : ""} onClick={() => { clear(); setMode("document"); }}><FileText size={15}/> {t.docs}</button>
      <button type="button" aria-pressed={mode === "spreadsheet"} className={mode === "spreadsheet" ? "active" : ""} onClick={() => { clear(); setMode("spreadsheet"); }}><Sheet size={15}/> {t.sheets}</button>
    </div>
    <div className="document-grid">
      <form className="document-upload-card" onSubmit={process}>
        <div className="document-icon">{mode === "document" ? <Upload size={23}/> : <Sheet size={23}/>}</div>
        <h2>{t.choose}</h2><p>{t.drop}</p>
        <input ref={inputRef} type="file" accept={mode === "document" ? ".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown" : ".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"} onChange={e => chooseFile(e.target.files?.[0])} aria-label={t.choose}/>
        <small>{mode === "document" ? t.supportedDocs : t.supportedSheets}</small>
        {file && <div className="document-selected"><FileText size={16}/><span>{file.name}</span><button type="button" onClick={clear} aria-label={t.clear}><Trash2 size={14}/></button></div>}
        <button className="generate-btn document-process" type="submit" disabled={!file || busy}>{busy ? <><LoaderCircle size={16} className="spin"/> {t.processing}</> : <><Upload size={16}/> {t.process} <ArrowRight size={15}/></>}</button>
        {error && <p className="document-error" role="alert">{error}</p>}
      </form>
      <aside className="document-privacy"><ShieldCheck size={22}/><h3>{t.privacy}</h3><p>{t.privacyText}</p><div>{t.footer}</div></aside>
    </div>
    <section className="document-result">
      <div className="document-result-head"><div><span>{mode === "document" ? t.result : t.preview}</span>{meta && <small>{meta.name}{meta.chars ? ` · ${meta.chars.toLocaleString()} characters` : ""}{meta.pages ? ` · ${meta.pages} pages` : ""}{meta.truncated ? " · truncated" : ""}</small>}</div>
        {(output || sheets.length > 0) && <div className="document-actions">{output && <button type="button" className="copy-btn" onClick={copy}>{copied ? <Check size={14}/> : <Copy size={14}/>} {copied ? t.copied : t.copy}</button>}<button type="button" className="secondary-btn" onClick={clear}><Trash2 size={14}/> {t.clear}</button></div>}
      </div>
      {output ? <><textarea className="document-output" readOnly value={output} aria-label={t.result}/><button type="button" className="secondary-btn document-use" onClick={() => onUseText(output)}>{t.use} <ArrowRight size={14}/></button></> : sheets.length ? <div className="spreadsheet-preview">{sheets.map((sheet, index) => <div className="spreadsheet-sheet" key={sheet.name + index}><div className="spreadsheet-sheet-title"><strong>{t.sheet}: {sheet.name}</strong><small>{sheet.rows} {t.rows} · {sheet.columns} {t.columns}</small></div><div className="spreadsheet-table-wrap"><table><tbody>{sheet.data.slice(0, 100).map((row, rowIndex) => <tr key={rowIndex}>{row.slice(0, 20).map((cell, cellIndex) => rowIndex === 0 ? <th key={cellIndex}>{cell == null ? "" : String(cell)}</th> : <td key={cellIndex}>{cell == null ? "" : String(cell)}</td>)}</tr>)}</tbody></table></div></div>)}</div> : <div className="document-empty"><FileText size={24}/><p>{t.empty}</p></div>}
    </section>
  </section>;
}
