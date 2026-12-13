import React from "react";
import { createRoot } from "react-dom/client";
import VideoStudio from "../src/VideoStudio.jsx";
import "../src/styles.css";
import "./standalone.css";
function Standalone() {
 const [language,setLanguage]=React.useState("en");
 return <div className="studio-standalone">
  <header className="standalone-header"><a href="https://www.flowchera21.bg5.net/" className="standalone-brand">AI Earning Wollega <span>VIDEO STUDIO · BY FLOWCHERA21</span></a><div><select aria-label="Interface language" value={language} onChange={e=>setLanguage(e.target.value)}><option value="en">English</option><option value="om">Afaan Oromoo</option><option value="am">አማርኛ</option></select><a href="https://www.flowchera21.bg5.net/">Main website ↗</a></div></header>
  <main><VideoStudio language={language} standalone/></main>
  <footer className="standalone-footer">© {new Date().getFullYear()} AI Earning Wollega · Video production workspace · Powered by FlowChera21 · AI output should be reviewed before publication</footer>
 </div>;
}
createRoot(document.getElementById("root")).render(<React.StrictMode><Standalone/></React.StrictMode>);