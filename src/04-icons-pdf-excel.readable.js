const getFYShort = () => {
  const y = getFY();
  return String(y).slice(2) + String(y + 1).slice(2);
};
const getMonthCode = () => String((/* @__PURE__ */ new Date()).getMonth() + 1).padStart(2, "0");
const SERIES_TYPES = [
  { id: "INV", label: "Tax Invoice (B2B & B2C)", defLetters: "INV" },
  { id: "INVDN", label: "Debit Note", defLetters: "INVDN" },
  { id: "INVCN", label: "Credit Note", defLetters: "INVCN" },
  { id: "INVNG", label: "Non-GST Invoice", defLetters: "INVNG" }
];
const getSeriesCfg = () => S.get(SK.SERIES, {});
const getSeriesLetters = (id) => {
  var _a;
  const cfg = getSeriesCfg();
  return cfg[id] && cfg[id].letters || ((_a = SERIES_TYPES.find((s) => s.id === id)) == null ? void 0 : _a.defLetters) || id;
};
const buildSeriesPrefix = (id) => `${getSeriesLetters(id)}${getFYShort()}${getMonthCode()}`;
const peekInvNo = (docType) => {
  const typeId = docType === "DEBIT NOTE" ? "INVDN" : docType === "CREDIT NOTE" ? "INVCN" : docType === "NON GST INVOICE" ? "INVNG" : "INV";
  const prefix = buildSeriesPrefix(typeId);
  const key = SK.CTR + "_" + typeId + "_" + getFY() + "_" + getMonthCode();
  const c = S.get(key, 1);
  return `${prefix}${String(c).padStart(4, "0")}`;
};
const commitInvNo = (docType) => {
  const typeId = docType === "DEBIT NOTE" ? "INVDN" : docType === "CREDIT NOTE" ? "INVCN" : docType === "NON GST INVOICE" ? "INVNG" : "INV";
  const key = SK.CTR + "_" + typeId + "_" + getFY() + "_" + getMonthCode();
  const c = S.get(key, 1);
  S.set(key, c + 1);
};
const genInvNo = peekInvNo;
const numberToWords = (amount) => {
  if (!amount || amount === 0) return "Zero Rupees Only";
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const toW = (n) => {
    if (n === 0) return "";
    if (n < 20) return ones[n] + " ";
    if (n < 100) return tens[Math.floor(n / 10)] + " " + (n % 10 ? ones[n % 10] + " " : "");
    return ones[Math.floor(n / 100)] + "Hundred " + (n % 100 ? toW(n % 100) : "");
  };
  const r = Math.floor(amount), p = Math.round((amount - r) * 100);
  let res = "";
  if (r > 0) {
    const cr = Math.floor(r / 1e7), lakh = Math.floor(r % 1e7 / 1e5), thou = Math.floor(r % 1e5 / 1e3), rest = r % 1e3;
    if (cr) res += toW(cr) + "Crore ";
    if (lakh) res += toW(lakh) + "Lakh ";
    if (thou) res += toW(thou) + "Thousand ";
    if (rest) res += toW(rest);
    res += "Rupees ";
  }
  if (p > 0) res += "and " + toW(p) + "Paise ";
  return res.trim() + " Only";
};
const logAudit = (action, detail, user) => {
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1e3;
  const logs = S.get(SK.AUDIT, []).filter((l) => new Date(l.ts).getTime() > thirtyDaysAgo);
  const entry = { id: Date.now().toString(), action, detail, user: (user == null ? void 0 : user.email) || "system", userName: (user == null ? void 0 : user.name) || "System", ts: (/* @__PURE__ */ new Date()).toISOString() };
  const updated = [entry, ...logs].slice(0, 500);
  S.set(SK.AUDIT, updated);
};
const seedUsers = () => {
  let users = S.get(SK.USERS, []);
  if (!Array.isArray(users)) users = [];
  const superAdminDefs = [
    { id: "SA1", email: "Adithya@business.com", name: "Adithya M", password: "Business@2026", role: "superadmin", active: true },
    { id: "SA2", email: "Invoice@business.com", name: "Invoice Admin", password: "Business@2026", role: "superadmin", active: true }
  ];
  let changed = false;
  superAdminDefs.forEach((sa) => {
    if (!users.find((u) => u.email.toLowerCase() === sa.email.toLowerCase())) {
      users = [sa, ...users];
      changed = true;
    }
  });
  if (changed) S.set(SK.USERS, users);
  return users;
};
let _toast = null;
let _toastSeq = 0;
const toast = { success: (m) => _toast && _toast(m, "success"), error: (m) => _toast && _toast(m, "error"), info: (m) => _toast && _toast(m, "info") };
const Toast = () => {
  const [list, setList] = useState([]);
  const dismiss = (id) => setList((p) => p.filter((x) => x.id !== id));
  useEffect(() => {
    _toast = (msg, type) => {
      const id = Date.now() + "-" + ++_toastSeq;
      setList((p) => [...p, { id, msg, type }]);
      setTimeout(() => dismiss(id), 3500);
    };
  }, []);
  return /* @__PURE__ */ React.createElement("div", { className: "toast-wrap" }, list.map((t) => /* @__PURE__ */ React.createElement("div", { key: t.id, className: `toast toast-${t.type}` }, /* @__PURE__ */ React.createElement("span", null, t.type === "success" ? "\u2713" : t.type === "error" ? "\u2717" : "i"), /* @__PURE__ */ React.createElement("span", { style: { flex: 1 } }, t.msg), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => dismiss(t.id),
      title: "Dismiss",
      "aria-label": "Dismiss notification",
      style: { background: "none", border: "none", cursor: "pointer", color: "inherit", opacity: 0.55, padding: "2px 0 2px 6px", lineHeight: 0, flexShrink: 0 },
      onMouseEnter: (e) => e.currentTarget.style.opacity = 1,
      onMouseLeave: (e) => e.currentTarget.style.opacity = 0.55
    },
    /* @__PURE__ */ React.createElement(Ic, { n: "x", s: 12 })
  ))));
};
