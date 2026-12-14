let currentCurrency = 'INR';
let currentToolIndex = 0;
let chartInstance = null;
let voiceEnabled = true;
let entranceSpoken = false;
let savedFavs = JSON.parse(localStorage.getItem('avr_30_favs') || '[1, 4, 8, 11, 16, 23]');
let calcHistory = JSON.parse(localStorage.getItem('avr_30_history') || '[]');
let lastCalculatedSummary = { tool: '', label: '', value: '', details: '' };

const HEARTFELT_WELCOME =
  "Welcome to FinCalc 30, crafted with care by AVR Tech Labs. May every calculation bring clarity, confidence, and prosperity to your journey. Let's begin!";

// ALL 30 TOOLS ACROSS 4 PHASES (Every numeric input starts at 0)
const TOOLS_CONFIG = [
  // ================= PHASE 1: MVP (CORE & HIGH TRAFFIC) =================
  {
    id: 1, phase: "phase1", phaseTitle: "Phase 1: Core MVP", icon: "🏦", name: "EMI Calculator",
    keywords: "home car personal loan emi bank interest installment",
    desc: "Calculate monthly EMI for Home, Car, or Personal loans with yearly amortization.",
    inputs: [
      { id: "p", label: "Loan Amount", min: 0, max: 10000000, step: 10000, val: 0, isCurr: true },
      { id: "r", label: "Interest Rate (% p.a)", min: 0, max: 25, step: 0.1, val: 0, suffix: "%" },
      { id: "t", label: "Loan Tenure (Years)", min: 0, max: 30, step: 1, val: 0, suffix: "Yrs" }
    ],
    calc: (v, fmt) => {
      if (v.p <= 0 || v.t <= 0) return emptyState("Monthly EMI", fmt(0), "Enter loan amount, rate & tenure");
      const r = v.r / 1200, n = v.t * 12;
      const emi = r === 0 ? v.p / n : (v.p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      const total = emi * n, interest = total - v.p;
      let bal = v.p; const rows = [];
      for (let yr = 1; yr <= v.t; yr++) {
        let yrInt = 0, yrPrin = 0;
        for (let m = 1; m <= 12; m++) {
          const intM = bal * r, prinM = emi - intM;
          yrInt += intM; yrPrin += prinM; bal = Math.max(0, bal - prinM);
        }
        rows.push([`Year ${yr}`, fmt(yrPrin), fmt(yrInt), fmt(bal)]);
      }
      return {
        primaryLabel: "Monthly EMI", primaryValue: fmt(emi),
        subtext: `Total payable over ${v.t} years (${n} months)`,
        stats: [
          { label: "Principal", val: fmt(v.p) },
          { label: "Total Interest", val: fmt(interest) },
          { label: "Total Payable", val: fmt(total) },
          { label: "Interest %", val: total > 0 ? ((interest / total) * 100).toFixed(1) + "%" : "0%" }
        ],
        chart: { labels: ["Principal", "Total Interest"], data: [v.p, Math.round(interest)] },
        schedule: { title: "📅 Yearly Loan Repayment Schedule", sub: "Principal vs Interest breakdown", headers: ["Year", "Principal", "Interest", "Balance"], rows }
      };
    }
  },
  {
    id: 2, phase: "phase1", phaseTitle: "Phase 1: Core MVP", icon: "🎂", name: "Age Calculator",
    keywords: "age dob birthday years months days",
    desc: "Calculate exact age in Years, Months, Days, and total days lived.",
    inputs: [
      { id: "dob", label: "Select Date of Birth", type: "date", val: "" }
    ],
    calc: (v) => {
      if (!v.dob) return emptyState("Exact Age", "0 Yrs, 0 Mos, 0 Days", "Select your Date of Birth");
      const dob = new Date(v.dob), now = new Date();
      let yrs = now.getFullYear() - dob.getFullYear();
      let mos = now.getMonth() - dob.getMonth();
      let days = now.getDate() - dob.getDate();
      if (days < 0) { mos--; days += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
      if (mos < 0) { yrs--; mos += 12; }
      const totalDays = Math.max(0, Math.floor((now - dob) / 86400000));
      return {
        primaryLabel: "Exact Age", primaryValue: `${Math.max(0, yrs)} Yrs, ${Math.max(0, mos)} Mos, ${Math.max(0, days)} Days`,
        subtext: `Total ${totalDays.toLocaleString()} days lived`,
        stats: [
          { label: "Total Months", val: Math.max(0, yrs * 12 + mos).toLocaleString() },
          { label: "Total Weeks", val: Math.floor(totalDays / 7).toLocaleString() }
        ]
      };
    }
  },
  {
    id: 3, phase: "phase1", phaseTitle: "Phase 1: Core MVP", icon: "➗", name: "Percentage Calculator",
    keywords: "percentage marks ratio part whole",
    desc: "Find X% of Y, or calculate percentage additions and remainders.",
    inputs: [
      { id: "pct", label: "Percentage (%)", min: 0, max: 100, step: 0.5, val: 0, suffix: "%" },
      { id: "num", label: "Of Total Value", min: 0, max: 1000000, step: 10, val: 0, suffix: "" }
    ],
    calc: (v) => {
      const res = (v.pct / 100) * v.num;
      return {
        primaryLabel: `${v.pct}% of ${v.num}`, primaryValue: res.toLocaleString(undefined, { maximumFractionDigits: 2 }),
        subtext: `Remaining value: ${(v.num - res).toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
        stats: [
          { label: "Calculated Part", val: res.toFixed(2) },
          { label: "Added (+%)", val: (v.num + res).toFixed(2) }
        ]
      };
    }
  },
  {
    id: 4, phase: "phase1", phaseTitle: "Phase 1: Core MVP", icon: "🏷️", name: "GST Calculator",
    keywords: "gst inclusive exclusive cgst sgst invoice tax",
    desc: "Calculate both GST Exclusive (Add GST) and GST Inclusive (Extract GST).",
    inputs: [
      {
        id: "mode", label: "Calculation Type", type: "select", val: "excl",
        options: [
          { label: "GST Exclusive (Add GST to Amount)", val: "excl" },
          { label: "GST Inclusive (Extract GST from Total)", val: "incl" }
        ]
      },
      { id: "amt", label: "Amount", min: 0, max: 1000000, step: 100, val: 0, isCurr: true },
      { id: "gst", label: "GST Slab (%)", min: 0, max: 28, step: 1, val: 0, suffix: "%" }
    ],
    calc: (v, fmt) => {
      let base = v.amt, tax = 0, total = v.amt;
      if (v.mode === "excl") {
        tax = v.amt * (v.gst / 100);
        total = v.amt + tax;
      } else {
        base = v.amt / (1 + v.gst / 100);
        tax = v.amt - base;
        total = v.amt;
      }
      return {
        primaryLabel: v.mode === "excl" ? "Total Including GST" : "Net Base Price",
        primaryValue: fmt(v.mode === "excl" ? total : base),
        subtext: `CGST: ${fmt(tax / 2)} | SGST: ${fmt(tax / 2)}`,
        stats: [
          { label: "Base Amount", val: fmt(base) },
          { label: "Total GST", val: fmt(tax) }
        ],
        chart: total > 0 ? { labels: ["Base Amount", "GST"], data: [Math.round(base), Math.round(tax)] } : null
      };
    }
  },
  {
    id: 5, phase: "phase1", phaseTitle: "Phase 1: Core MVP", icon: "🛍️", name: "Discount & Sale Price",
    keywords: "discount sale offer mrp shopping savings",
    desc: "Calculate final sale price and total money saved after discount.",
    inputs: [
      { id: "mrp", label: "Original MRP Price", min: 0, max: 500000, step: 100, val: 0, isCurr: true },
      { id: "disc", label: "Discount (%)", min: 0, max: 95, step: 1, val: 0, suffix: "%" }
    ],
    calc: (v, fmt) => {
      const saved = v.mrp * (v.disc / 100);
      const finalP = v.mrp - saved;
      return {
        primaryLabel: "Final Sale Price", primaryValue: fmt(finalP),
        subtext: `Total Savings: ${fmt(saved)} (${v.disc}% OFF)`,
        stats: [
          { label: "Original Price", val: fmt(v.mrp) },
          { label: "You Save", val: fmt(saved) }
        ],
        chart: v.mrp > 0 ? { labels: ["Final Price", "Saved"], data: [Math.round(finalP), Math.round(saved)] } : null
      };
    }
  },
  {
    id: 6, phase: "phase1", phaseTitle: "Phase 1: Core MVP", icon: "❤️", name: "BMI Health Calculator",
    keywords: "bmi weight height health fitness ideal weight",
    desc: "Check Body Mass Index (BMI) and your healthy ideal weight range.",
    inputs: [
      { id: "w", label: "Weight (kg)", min: 0, max: 200, step: 1, val: 0, suffix: "kg" },
      { id: "h", label: "Height (cm)", min: 0, max: 230, step: 1, val: 0, suffix: "cm" }
    ],
    calc: (v) => {
      if (v.w <= 0 || v.h <= 0) return emptyState("BMI Score", "0.0", "Enter weight & height");
      const hm = v.h / 100, bmi = v.w / (hm * hm);
      let status = "Normal Weight ✅";
      if (bmi < 18.5) status = "Underweight ⚠️";
      else if (bmi >= 25 && bmi < 30) status = "Overweight ⚠️";
      else if (bmi >= 30) status = "Obese 🚨";
      return {
        primaryLabel: "Your BMI Score", primaryValue: bmi.toFixed(1),
        subtext: `Category: ${status}`,
        stats: [
          { label: "Status", val: status },
          { label: "Ideal Range", val: `${(18.5 * hm * hm).toFixed(1)}–${(24.9 * hm * hm).toFixed(1)} kg` }
        ]
      };
    }
  },
  {
    id: 7, phase: "phase1", phaseTitle: "Phase 1: Core MVP", icon: "📏", name: "All-in-One Unit Converter",
    keywords: "unit converter length weight temperature km miles kg pounds celsius fahrenheit",
    desc: "Convert Length, Weight, and Temperature units instantly.",
    inputs: [
      {
        id: "mode", label: "Conversion Type", type: "select", val: "km_mi",
        options: [
          { label: "Length: Kilometers → Miles", val: "km_mi" },
          { label: "Length: Feet → Meters", val: "ft_m" },
          { label: "Weight: Kilograms → Pounds (lbs)", val: "kg_lb" },
          { label: "Temp: Celsius (°C) → Fahrenheit (°F)", val: "c_f" }
        ]
      },
      { id: "val", label: "Input Value", min: -50, max: 10000, step: 1, val: 0, suffix: "" }
    ],
    calc: (v) => {
      let out = 0, unit = "";
      if (v.mode === "km_mi") { out = v.val * 0.621371; unit = "Miles"; }
      else if (v.mode === "ft_m") { out = v.val * 0.3048; unit = "Meters"; }
      else if (v.mode === "kg_lb") { out = v.val * 2.20462; unit = "Pounds"; }
      else if (v.mode === "c_f") { out = v.val === 0 ? 0 : (v.val * 9/5) + 32; unit = "°F"; }
      return {
        primaryLabel: "Converted Result", primaryValue: `${out.toFixed(2)} ${unit}`,
        subtext: "Instant precision conversion",
        stats: [
          { label: "Input", val: v.val.toString() },
          { label: "Target Unit", val: unit }
        ]
      };
    }
  },

  // ================= PHASE 2: FINANCE & INVESTMENT =================
  {
    id: 8, phase: "phase2", phaseTitle: "Phase 2: Finance", icon: "🚀", name: "SIP & Mutual Fund Return",
    keywords: "sip mutual fund monthly investment wealth corpus",
    desc: "Calculate future wealth from monthly SIP investments with yearly growth table.",
    inputs: [
      { id: "inv", label: "Monthly SIP Amount", min: 0, max: 200000, step: 500, val: 0, isCurr: true },
      { id: "r", label: "Expected Return (% p.a)", min: 0, max: 25, step: 0.5, val: 0, suffix: "%" },
      { id: "t", label: "Duration (Years)", min: 0, max: 35, step: 1, val: 0, suffix: "Yrs" }
    ],
    calc: (v, fmt) => {
      if (v.inv <= 0 || v.t <= 0) return emptyState("Future Corpus", fmt(0), "Enter monthly SIP & years");
      const r = v.r / 1200, n = v.t * 12;
      const fv = r === 0 ? v.inv * n : v.inv * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
      const invested = v.inv * n, gain = fv - invested;
      const rows = [];
      for (let yr = 1; yr <= v.t; yr++) {
        const m = yr * 12;
        const valYr = r === 0 ? v.inv * m : v.inv * ((Math.pow(1 + r, m) - 1) / r) * (1 + r);
        rows.push([`Year ${yr}`, fmt(v.inv * m), fmt(valYr - v.inv * m), fmt(valYr)]);
      }
      return {
        primaryLabel: "Expected Future Corpus", primaryValue: fmt(fv),
        subtext: `Total gain: ${fmt(gain)} over ${v.t} years`,
        stats: [
          { label: "Invested Amount", val: fmt(invested) },
          { label: "Est. Wealth Gain", val: fmt(gain) }
        ],
        chart: { labels: ["Invested", "Wealth Gain"], data: [invested, Math.round(gain)] },
        schedule: { title: "📅 Yearly SIP Growth Table", sub: "Annual wealth compounding", headers: ["Year", "Invested", "Gain", "Total Value"], rows }
      };
    }
  },
  {
    id: 9, phase: "phase2", phaseTitle: "Phase 2: Finance", icon: "🏛️", name: "FD & RD Calculator",
    keywords: "fixed deposit recurring deposit bank maturity interest",
    desc: "Calculate Fixed Deposit maturity value with quarterly bank compounding.",
    inputs: [
      { id: "p", label: "Deposit Amount", min: 0, max: 10000000, step: 5000, val: 0, isCurr: true },
      { id: "r", label: "Interest Rate (% p.a)", min: 0, max: 14, step: 0.1, val: 0, suffix: "%" },
      { id: "t", label: "Tenure (Years)", min: 0, max: 15, step: 1, val: 0, suffix: "Yrs" }
    ],
    calc: (v, fmt) => {
      if (v.p <= 0 || v.t <= 0) return emptyState("Maturity Amount", fmt(0), "Enter deposit details");
      const mat = v.p * Math.pow(1 + (v.r / 400), 4 * v.t);
      const gain = mat - v.p;
      return {
        primaryLabel: "FD Maturity Value", primaryValue: fmt(mat),
        subtext: `Total interest earned: ${fmt(gain)}`,
        stats: [
          { label: "Principal", val: fmt(v.p) },
          { label: "Interest Earned", val: fmt(gain) }
        ],
        chart: { labels: ["Principal", "Interest"], data: [v.p, Math.round(gain)] }
      };
    }
  },
  {
    id: 10, phase: "phase2", phaseTitle: "Phase 2: Finance", icon: "🌾", name: "Simple & Village Interest",
    keywords: "village interest vaddi monthly interest simple compound nela vaddi",
    desc: "Calculate Simple/Compound Interest & Indian Village Monthly Interest (₹ per ₹100/month).",
    inputs: [
      {
        id: "mode", label: "Interest Mode", type: "select", val: "village",
        options: [
          { label: "Village Monthly Rate (₹ per ₹100 / month)", val: "village" },
          { label: "Annual Simple Interest (% p.a)", val: "simple" },
          { label: "Annual Compound Interest (% p.a)", val: "compound" }
        ]
      },
      { id: "p", label: "Principal Amount", min: 0, max: 10000000, step: 5000, val: 0, isCurr: true },
      { id: "r", label: "Interest Rate (₹ or %)", min: 0, max: 36, step: 0.25, val: 0, suffix: "" },
      { id: "m", label: "Duration (Months)", min: 0, max: 120, step: 1, val: 0, suffix: "Mos" }
    ],
    calc: (v, fmt) => {
      if (v.p <= 0 || v.m <= 0) return emptyState("Total Interest", fmt(0), "Enter principal, rate & months");
      let interest = 0;
      if (v.mode === "village") {
        interest = (v.p / 100) * v.r * v.m;
      } else if (v.mode === "simple") {
        interest = (v.p * v.r * (v.m / 12)) / 100;
      } else {
        interest = v.p * Math.pow(1 + v.r / 100, v.m / 12) - v.p;
      }
      const total = v.p + interest;
      return {
        primaryLabel: "Total Interest", primaryValue: fmt(interest),
        subtext: `Monthly Interest: ${fmt(interest / v.m)} | Total Payable: ${fmt(total)}`,
        stats: [
          { label: "Principal", val: fmt(v.p) },
          { label: "Total Payable", val: fmt(total) }
        ],
        chart: { labels: ["Principal", "Interest"], data: [v.p, Math.round(interest)] }
      };
    }
  },
  {
    id: 11, phase: "phase2", phaseTitle: "Phase 2: Finance", icon: "🥇", name: "Gold Price & Jewellery",
    keywords: "gold silver jewelry 22k 24k wastage making charges gst",
    desc: "Calculate final gold jewellery bill with Wastage (VA), Making Charges & 3% GST.",
    inputs: [
      { id: "grams", label: "Gold Weight (Grams)", min: 0, max: 500, step: 0.5, val: 0, suffix: "g" },
      { id: "rate", label: "Gold Rate / Gram", min: 0, max: 15000, step: 50, val: 0, isCurr: true },
      { id: "wast", label: "Wastage + Making (%)", min: 0, max: 30, step: 1, val: 0, suffix: "%" }
    ],
    calc: (v, fmt) => {
      if (v.grams <= 0 || v.rate <= 0) return emptyState("Final Jewellery Price", fmt(0), "Enter gold weight & rate");
      const baseGold = v.grams * v.rate;
      const charges = baseGold * (v.wast / 100);
      const gst = (baseGold + charges) * 0.03;
      const total = baseGold + charges + gst;
      return {
        primaryLabel: "Final Jewellery Bill", primaryValue: fmt(total),
        subtext: `Includes ${fmt(charges)} Making/Wastage + ${fmt(gst)} (3% GST)`,
        stats: [
          { label: "Pure Gold Value", val: fmt(baseGold) },
          { label: "Charges + 3% GST", val: fmt(charges + gst) }
        ],
        chart: { labels: ["Gold Value", "Wastage/Making", "3% GST"], data: [Math.round(baseGold), Math.round(charges), Math.round(gst)] }
      };
    }
  },
  {
    id: 12, phase: "phase2", phaseTitle: "Phase 2: Finance", icon: "💼", name: "Salary / In-Hand Pay",
    keywords: "salary ctc in hand take home pf monthly pay",
    desc: "Convert annual CTC package into exact monthly take-home in-hand salary.",
    inputs: [
      { id: "ctc", label: "Annual CTC Package", min: 0, max: 10000000, step: 25000, val: 0, isCurr: true },
      { id: "pf", label: "PF & Deductions (%)", min: 0, max: 30, step: 1, val: 0, suffix: "%" }
    ],
    calc: (v, fmt) => {
      if (v.ctc <= 0) return emptyState("Monthly In-Hand", fmt(0), "Enter annual CTC");
      const grossM = v.ctc / 12;
      const dedM = grossM * (v.pf / 100);
      const netM = grossM - dedM;
      return {
        primaryLabel: "Monthly In-Hand Salary", primaryValue: fmt(netM),
        subtext: `Annual Take-Home: ${fmt(netM * 12)}`,
        stats: [
          { label: "Monthly Gross", val: fmt(grossM) },
          { label: "Monthly Deductions", val: fmt(dedM) }
        ],
        chart: { labels: ["In-Hand Salary", "Deductions"], data: [Math.round(netM), Math.round(dedM)] }
      };
    }
  },
  {
    id: 13, phase: "phase2", phaseTitle: "Phase 2: Finance", icon: "💱", name: "Currency Converter",
    keywords: "currency converter usd inr eur gbp aed dollar rupee",
    desc: "Convert between USD, EUR, GBP, AED, and INR using standard exchange rates.",
    inputs: [
      {
        id: "pair", label: "Currency Pair", type: "select", val: "84.5",
        options: [
          { label: "USD ($) → INR (₹) [~84.5]", val: "84.5" },
          { label: "EUR (€) → INR (₹) [~90.2]", val: "90.2" },
          { label: "GBP (£) → INR (₹) [~107.5]", val: "107.5" },
          { label: "AED (د.إ) → INR (₹) [~23.0]", val: "23.0" }
        ]
      },
      { id: "amt", label: "Foreign Currency Amount", min: 0, max: 100000, step: 10, val: 0, suffix: "" }
    ],
    calc: (v) => {
      const rate = parseFloat(v.pair);
      const inr = v.amt * rate;
      return {
        primaryLabel: "Converted INR Amount", primaryValue: "₹ " + inr.toLocaleString('en-IN', { maximumFractionDigits: 2 }),
        subtext: `Applied Rate: 1 Unit = ₹ ${rate}`,
        stats: [
          { label: "Input Amount", val: v.amt.toLocaleString() },
          { label: "Exchange Rate", val: "₹ " + rate }
        ]
      };
    }
  },
  {
    id: 14, phase: "phase2", phaseTitle: "Phase 2: Finance", icon: "🧾", name: "Income Tax (Old vs New)",
    keywords: "income tax old regime new regime slab savings",
    desc: "Compare estimated annual Income Tax under New Regime vs Old Regime.",
    inputs: [
      { id: "inc", label: "Annual Gross Income", min: 0, max: 5000000, step: 25000, val: 0, isCurr: true },
      { id: "ded", label: "80C / HRA Deductions (Old)", min: 0, max: 500000, step: 10000, val: 0, isCurr: true }
    ],
    calc: (v, fmt) => {
      if (v.inc <= 0) return emptyState("Recommended Tax", fmt(0), "Enter annual income");
      const newTaxable = Math.max(0, v.inc - 75000);
      let newTax = 0;
      if (newTaxable > 700000) {
        if (newTaxable > 1000000) newTax = 30000 + (newTaxable - 1000000) * 0.15;
        else newTax = (newTaxable - 700000) * 0.10;
      }
      const oldTaxable = Math.max(0, v.inc - 50000 - v.ded);
      let oldTax = 0;
      if (oldTaxable > 500000) {
        if (oldTaxable > 1000000) oldTax = 112500 + (oldTaxable - 1000000) * 0.30;
        else oldTax = 12500 + (oldTaxable - 500000) * 0.20;
      }
      const better = newTax <= oldTax ? "New Regime Saves More" : "Old Regime Saves More";
      return {
        primaryLabel: `New Regime Tax: ${fmt(newTax)}`, primaryValue: better,
        subtext: `Old Regime Est. Tax: ${fmt(oldTax)} | Diff: ${fmt(Math.abs(newTax - oldTax))}`,
        stats: [
          { label: "New Regime Tax", val: fmt(newTax) },
          { label: "Old Regime Tax", val: fmt(oldTax) }
        ],
        chart: { labels: ["New Regime Tax", "Old Regime Tax"], data: [Math.round(newTax), Math.round(oldTax)] }
      };
    }
  },
  {
    id: 15, phase: "phase2", phaseTitle: "Phase 2: Finance", icon: "🏖️", name: "PPF / EPF & Retirement",
    keywords: "ppf epf retirement provident fund corpus pension",
    desc: "Project long-term tax-free PPF / EPF retirement corpus.",
    inputs: [
      { id: "yrInv", label: "Yearly Contribution", min: 0, max: 500000, step: 5000, val: 0, isCurr: true },
      { id: "r", label: "Interest Rate (%)", min: 0, max: 12, step: 0.1, val: 0, suffix: "%" },
      { id: "t", label: "Years (Min 15 for PPF)", min: 0, max: 40, step: 1, val: 0, suffix: "Yrs" }
    ],
    calc: (v, fmt) => {
      if (v.yrInv <= 0 || v.t <= 0) return emptyState("Maturity Corpus", fmt(0), "Enter yearly deposit, rate & tenure");
      const r = v.r / 100;
      const mat = r === 0 ? v.yrInv * v.t : v.yrInv * ((Math.pow(1 + r, v.t) - 1) / r) * (1 + r);
      const invested = v.yrInv * v.t;
      return {
        primaryLabel: "Retirement Maturity Value", primaryValue: fmt(mat),
        subtext: `Interest gained: ${fmt(mat - invested)}`,
        stats: [
          { label: "Total Deposited", val: fmt(invested) },
          { label: "Interest Earned", val: fmt(mat - invested) }
        ],
        chart: { labels: ["Deposited", "Interest"], data: [invested, Math.round(mat - invested)] }
      };
    }
  },

  // ================= PHASE 3: DAILY UTILITIES & LOCAL NEEDS =================
  {
    id: 16, phase: "phase3", phaseTitle: "Phase 3: Daily & Local", icon: "🗺️", name: "Land / Area Converter",
    keywords: "land area acres cents sq yards sq feet guntas plot measurement",
    desc: "Convert Indian land measurements: Acres, Cents, Sq. Yards (Gajalu), Sq. Feet & Guntas.",
    inputs: [
      {
        id: "fromUnit", label: "Select Input Unit", type: "select", val: "cents",
        options: [
          { label: "Cents (సెంట్లు)", val: "cents" },
          { label: "Acres (ఎకరాలు)", val: "acres" },
          { label: "Sq. Yards / Gajalu (గజాలు)", val: "sqyards" },
          { label: "Sq. Feet (చదరపు అడుగులు)", val: "sqft" },
          { label: "Guntas (గుంటలు)", val: "guntas" }
        ]
      },
      { id: "val", label: "Land Area Value", min: 0, max: 100000, step: 1, val: 0, suffix: "" }
    ],
    calc: (v) => {
      let sqft = 0;
      if (v.fromUnit === "cents") sqft = v.val * 435.6;
      else if (v.fromUnit === "acres") sqft = v.val * 43560;
      else if (v.fromUnit === "sqyards") sqft = v.val * 9;
      else if (v.fromUnit === "sqft") sqft = v.val;
      else if (v.fromUnit === "guntas") sqft = v.val * 1089;

      const acres = sqft / 43560;
      const cents = sqft / 435.6;
      const sqyards = sqft / 9;
      const guntas = sqft / 1089;

      return {
        primaryLabel: "Equivalent Sq. Yards (గజాలు)", primaryValue: `${sqyards.toLocaleString(undefined, { maximumFractionDigits: 2 })} Sq. Yds`,
        subtext: `${acres.toFixed(4)} Acres • ${cents.toFixed(2)} Cents`,
        stats: [
          { label: "Acres / Cents", val: `${acres.toFixed(3)} Ac / ${cents.toFixed(2)} Ct` },
          { label: "Sq. Feet / Guntas", val: `${Math.round(sqft).toLocaleString()} ft² / ${guntas.toFixed(2)} Gn` }
        ]
      };
    }
  },
  {
    id: 17, phase: "phase3", phaseTitle: "Phase 3: Daily & Local", icon: "⛽", name: "Fuel Cost & Mileage",
    keywords: "petrol diesel fuel mileage trip car bike cost",
    desc: "Calculate trip fuel budget and per-kilometer travel expense.",
    inputs: [
      { id: "dist", label: "Distance (km)", min: 0, max: 3000, step: 10, val: 0, suffix: "km" },
      { id: "mil", label: "Vehicle Mileage (km/l)", min: 0, max: 80, step: 1, val: 0, suffix: "km/l" },
      { id: "price", label: "Fuel Price / Liter", min: 0, max: 150, step: 1, val: 0, isCurr: true }
    ],
    calc: (v, fmt) => {
      if (v.dist <= 0 || v.mil <= 0) return emptyState("Trip Fuel Cost", fmt(0), "Enter distance, mileage & fuel price");
      const liters = v.dist / v.mil;
      const cost = liters * v.price;
      return {
        primaryLabel: "Total Fuel Cost", primaryValue: fmt(cost),
        subtext: `Fuel needed: ${liters.toFixed(2)} Liters`,
        stats: [
          { label: "Cost per KM", val: fmt(cost / v.dist) },
          { label: "Fuel Required", val: liters.toFixed(2) + " L" }
        ]
      };
    }
  },
  {
    id: 18, phase: "phase3", phaseTitle: "Phase 3: Daily & Local", icon: "💡", name: "Electricity Bill Estimator",
    keywords: "electricity bill watts appliance hours kwh power current",
    desc: "Estimate monthly power bill from appliance wattage and daily usage hours.",
    inputs: [
      { id: "watts", label: "Total Appliance Load (Watts)", min: 0, max: 10000, step: 50, val: 0, suffix: "W" },
      { id: "hrs", label: "Daily Usage (Hours/Day)", min: 0, max: 24, step: 0.5, val: 0, suffix: "Hrs" },
      { id: "rate", label: "Tariff Rate / Unit (kWh)", min: 0, max: 15, step: 0.5, val: 0, isCurr: true }
    ],
    calc: (v, fmt) => {
      const monthlyUnits = (v.watts * v.hrs * 30) / 1000;
      const bill = monthlyUnits * v.rate;
      return {
        primaryLabel: "Estimated Monthly Bill", primaryValue: fmt(bill),
        subtext: `Monthly consumption: ${monthlyUnits.toFixed(1)} Units (kWh)`,
        stats: [
          { label: "Monthly Units", val: monthlyUnits.toFixed(1) + " kWh" },
          { label: "Daily Cost", val: fmt(bill / 30) }
        ]
      };
    }
  },
  {
    id: 19, phase: "phase3", phaseTitle: "Phase 3: Daily & Local", icon: "🍕", name: "Split Bill Calculator",
    keywords: "split bill group friends dinner trip share tip",
    desc: "Divide restaurant or group trip expenses fairly among friends.",
    inputs: [
      { id: "bill", label: "Total Bill Amount", min: 0, max: 200000, step: 50, val: 0, isCurr: true },
      { id: "tip", label: "Tip / Service (%)", min: 0, max: 30, step: 1, val: 0, suffix: "%" },
      { id: "ppl", label: "Number of People", min: 0, max: 50, step: 1, val: 0, suffix: "Ppl" }
    ],
    calc: (v, fmt) => {
      if (v.bill <= 0 || v.ppl <= 0) return emptyState("Per Person Share", fmt(0), "Enter bill amount & people count");
      const total = v.bill + (v.bill * v.tip / 100);
      const each = total / v.ppl;
      return {
        primaryLabel: "Per Person Share", primaryValue: fmt(each),
        subtext: `Total bill with tip: ${fmt(total)}`,
        stats: [
          { label: "Total with Tip", val: fmt(total) },
          { label: "Split Count", val: v.ppl + " People" }
        ]
      };
    }
  },
  {
    id: 20, phase: "phase3", phaseTitle: "Phase 3: Daily & Local", icon: "📆", name: "Date Diff & Working Days",
    keywords: "date difference working days business days calendar duration",
    desc: "Calculate exact days, weeks, and Monday–Friday working days between two dates.",
    inputs: [
      { id: "d1", label: "Start Date", type: "date", val: "" },
      { id: "d2", label: "End Date", type: "date", val: "" }
    ],
    calc: (v) => {
      if (!v.d1 || !v.d2) return emptyState("Total Days", "0 Days", "Select both Start and End dates");
      const start = new Date(v.d1), end = new Date(v.d2);
      const diffDays = Math.round(Math.abs((end - start) / 86400000));
      let workDays = 0;
      const cur = new Date(Math.min(start, end)), last = new Date(Math.max(start, end));
      while (cur <= last) {
        const day = cur.getDay();
        if (day !== 0 && day !== 6) workDays++;
        cur.setDate(cur.getDate() + 1);
      }
      return {
        primaryLabel: "Total Calendar Days", primaryValue: `${diffDays} Days`,
        subtext: `Includes ${workDays} Working Days (Mon–Fri)`,
        stats: [
          { label: "Working Days", val: workDays + " Days" },
          { label: "Weeks", val: (diffDays / 7).toFixed(1) + " Weeks" }
        ]
      };
    }
  },
  {
    id: 21, phase: "phase3", phaseTitle: "Phase 3: Daily & Local", icon: "🏗️", name: "Home Paint & Tile Estimator",
    keywords: "home construction paint tiles flooring sqft room estimator",
    desc: "Estimate paint liters or floor tiles required for your room area.",
    inputs: [
      { id: "sqft", label: "Total Wall / Floor Area (Sq. Ft)", min: 0, max: 20000, step: 50, val: 0, suffix: "ft²" },
      { id: "coats", label: "Paint Coats (1 to 3)", min: 0, max: 4, step: 1, val: 0, suffix: "Coats" }
    ],
    calc: (v) => {
      if (v.sqft <= 0) return emptyState("Material Needed", "0 Liters / 0 Boxes", "Enter area in Sq. Feet");
      const coats = Math.max(1, v.coats);
      const paintLiters = (v.sqft * coats) / 120;
      const tileBoxes = Math.ceil((v.sqft * 1.1) / 16);
      return {
        primaryLabel: "Paint / Tiles Needed", primaryValue: `${paintLiters.toFixed(1)} L Paint`,
        subtext: `Or ~${tileBoxes} Tile Boxes (16 sq.ft/box with 10% extra)`,
        stats: [
          { label: "Paint Required", val: paintLiters.toFixed(1) + " Liters" },
          { label: "Floor Tile Boxes", val: tileBoxes + " Boxes" }
        ]
      };
    }
  },

  // ================= PHASE 4: STUDENTS, HEALTH & NICHE TOOLS =================
  {
    id: 22, phase: "phase4", phaseTitle: "Phase 4: Students & Smart", icon: "🎓", name: "CGPA to Percentage",
    keywords: "cgpa gpa percentage marks university college exam",
    desc: "Convert college CGPA (10-point scale) to exact Percentage.",
    inputs: [
      { id: "cgpa", label: "Your CGPA (Out of 10)", min: 0, max: 10, step: 0.05, val: 0, suffix: "CGPA" },
      { id: "mult", label: "Multiplier (9.5 or 10)", min: 0, max: 10, step: 0.5, val: 0, suffix: "x" }
    ],
    calc: (v) => {
      const mult = v.mult > 0 ? v.mult : 9.5;
      const pct = Math.min(100, v.cgpa * mult);
      return {
        primaryLabel: "Equivalent Percentage", primaryValue: pct.toFixed(2) + "%",
        subtext: pct >= 75 ? "First Class with Distinction 🌟" : pct >= 60 ? "First Class ✅" : "Enter CGPA to view grade",
        stats: [
          { label: "CGPA", val: v.cgpa.toFixed(2) },
          { label: "Scale Factor", val: mult + "x" }
        ]
      };
    }
  },
  {
    id: 23, phase: "phase4", phaseTitle: "Phase 4: Students & Smart", icon: "📚", name: "75% Attendance Tracker",
    keywords: "college attendance 75 percent bunk classes student",
    desc: "Find how many classes you must attend to reach 75% (or safely bunk!).",
    inputs: [
      { id: "held", label: "Total Classes Conducted", min: 0, max: 1000, step: 1, val: 0, suffix: "Classes" },
      { id: "att", label: "Classes You Attended", min: 0, max: 1000, step: 1, val: 0, suffix: "Attended" }
    ],
    calc: (v) => {
      if (v.held <= 0) return emptyState("Current Attendance", "0.0%", "Enter total & attended classes");
      const currPct = (v.att / v.held) * 100;
      let advice = "";
      if (currPct >= 75) {
        const canBunk = Math.floor((v.att - 0.75 * v.held) / 0.75);
        advice = `Safe! You can bunk ${canBunk} upcoming classes.`;
      } else {
        const need = Math.ceil((0.75 * v.held - v.att) / 0.25);
        advice = `Attend next ${need} classes continuously to hit 75%!`;
      }
      return {
        primaryLabel: "Current Attendance", primaryValue: currPct.toFixed(2) + "%",
        subtext: advice,
        stats: [
          { label: "Target", val: "75.00%" },
          { label: "Classes Missed", val: Math.max(0, v.held - v.att) + " Classes" }
        ]
      };
    }
  },
  {
    id: 24, phase: "phase4", phaseTitle: "Phase 4: Students & Smart", icon: "🥗", name: "Daily Calorie & Water",
    keywords: "calorie bmr water intake fitness diet nutrition",
    desc: "Calculate daily BMR calorie needs and recommended water intake in liters.",
    inputs: [
      { id: "w", label: "Body Weight (kg)", min: 0, max: 200, step: 1, val: 0, suffix: "kg" },
      { id: "h", label: "Height (cm)", min: 0, max: 230, step: 1, val: 0, suffix: "cm" },
      { id: "age", label: "Age (Years)", min: 0, max: 100, step: 1, val: 0, suffix: "Yrs" }
    ],
    calc: (v) => {
      if (v.w <= 0) return emptyState("Daily Calories", "0 kcal", "Enter weight, height & age");
      const bmr = (10 * v.w) + (6.25 * v.h) - (5 * v.age) + 5;
      const waterLiters = v.w * 0.033;
      return {
        primaryLabel: "Daily Maintenance Calories", primaryValue: `${Math.round(bmr * 1.375)} kcal`,
        subtext: `Recommended Water Intake: ${waterLiters.toFixed(1)} Liters / day`,
        stats: [
          { label: "Basal BMR", val: Math.round(bmr) + " kcal" },
          { label: "Daily Water", val: waterLiters.toFixed(1) + " Liters" }
        ]
      };
    }
  },
  {
    id: 25, phase: "phase4", phaseTitle: "Phase 4: Students & Smart", icon: "🤰", name: "Pregnancy Due Date",
    keywords: "pregnancy due date baby delivery lmp weeks",
    desc: "Estimate expected delivery due date and current pregnancy week from LMP.",
    inputs: [
      { id: "lmp", label: "First Day of Last Period (LMP)", type: "date", val: "" }
    ],
    calc: (v) => {
      if (!v.lmp) return emptyState("Estimated Due Date", "Select LMP Date", "Choose date to calculate due date");
      const lmp = new Date(v.lmp);
      const due = new Date(lmp.getTime() + 280 * 86400000);
      const weeksDone = Math.max(0, Math.floor((new Date() - lmp) / (7 * 86400000)));
      return {
        primaryLabel: "Estimated Due Date", primaryValue: due.toDateString(),
        subtext: `Current Progress: ~${weeksDone} Weeks completed`,
        stats: [
          { label: "Gestation Term", val: "40 Weeks (280 Days)" },
          { label: "Weeks Elapsed", val: weeksDone + " Weeks" }
        ]
      };
    }
  },
  {
    id: 26, phase: "phase4", phaseTitle: "Phase 4: Students & Smart", icon: "🌍", name: "Time Zone Converter",
    keywords: "time zone ist est pst gmt uae dubai world clock",
    desc: "Convert Indian Standard Time (IST) to US (EST/PST), UK (GMT), and Dubai (GST).",
    inputs: [
      { id: "hr", label: "IST Hour (0 to 23)", min: 0, max: 23, step: 1, val: 0, suffix: "Hr" },
      { id: "min", label: "IST Minute (0 to 59)", min: 0, max: 59, step: 5, val: 0, suffix: "Min" }
    ],
    calc: (v) => {
      const totalMinsIST = v.hr * 60 + v.min;
      const fmtTime = (offsetMins) => {
        let m = (totalMinsIST + offsetMins + 1440) % 1440;
        const hh = String(Math.floor(m / 60)).padStart(2, '0');
        const mm = String(m % 60).padStart(2, '0');
        return `${hh}:${mm}`;
      };
      return {
        primaryLabel: "US Eastern (EST) / UK (GMT)", primaryValue: `${fmtTime(-630)} EST | ${fmtTime(-330)} GMT`,
        subtext: `IST ${fmtTime(0)} → Dubai: ${fmtTime(-90)} GST | US PST: ${fmtTime(-810)}`,
        stats: [
          { label: "US Pacific (PST)", val: fmtTime(-810) },
          { label: "Dubai / UAE (GST)", val: fmtTime(-90) }
        ]
      };
    }
  },
  {
    id: 27, phase: "phase4", phaseTitle: "Phase 4: Students & Smart", icon: "💾", name: "Data & Download Time",
    keywords: "data storage gb mb download time internet speed mbps",
    desc: "Convert GB/MB/TB and estimate file download time from your internet speed.",
    inputs: [
      { id: "gb", label: "File Size (GB)", min: 0, max: 2000, step: 1, val: 0, suffix: "GB" },
      { id: "mbps", label: "Internet Speed (Mbps)", min: 0, max: 1000, step: 5, val: 0, suffix: "Mbps" }
    ],
    calc: (v) => {
      const mb = v.gb * 1024;
      if (v.gb <= 0 || v.mbps <= 0) return emptyState("Download Time", "0 Secs", `${mb.toLocaleString()} MB total size`);
      const secs = (v.gb * 8192) / v.mbps;
      const mins = Math.floor(secs / 60), remS = Math.round(secs % 60);
      return {
        primaryLabel: "Estimated Download Time", primaryValue: `${mins}m ${remS}s`,
        subtext: `File Size: ${mb.toLocaleString()} MB (${(v.gb / 1024).toFixed(3)} TB)`,
        stats: [
          { label: "Size in MB", val: mb.toLocaleString() + " MB" },
          { label: "Real Speed", val: (v.mbps / 8).toFixed(1) + " MB/s" }
        ]
      };
    }
  },
  {
    id: 28, phase: "phase4", phaseTitle: "Phase 4: Students & Smart", icon: "🧮", name: "Scientific Calculator",
    keywords: "scientific calculator math sin cos tan log sqrt",
    desc: "Quick math & scientific expression calculator right inside your browser.",
    inputs: [
      { id: "expr", label: "Math Expression (e.g., 25*4 + sqrt(144))", type: "text", val: "" }
    ],
    calc: (v) => {
      const raw = (v.expr || "").trim();
      if (!raw) return emptyState("Calculator Result", "0", "Type an expression or click buttons below");
      let ans = "Typing...";
      try {
        const sanitized = raw.replace(/sin/g, 'Math.sin').replace(/cos/g, 'Math.cos').replace(/tan/g, 'Math.tan').replace(/sqrt/g, 'Math.sqrt').replace(/\^/g, '**');
        const evalRes = Function(`"use strict"; return (${sanitized})`)();
        ans = Number.isFinite(evalRes) ? Number(evalRes.toFixed(6)).toString() : "Error";
      } catch { ans = "Typing..."; }
      return {
        primaryLabel: "Evaluated Answer", primaryValue: ans,
        subtext: `Expression: ${raw}`,
        stats: [
          { label: "Input Length", val: raw.length + " chars" },
          { label: "Mode", val: "Standard / Rad" }
        ]
      };
    }
  },
  {
    id: 29, phase: "phase4", phaseTitle: "Phase 4: Students & Smart", icon: "⏱️", name: "Work Hours & Overtime Pay",
    keywords: "work hours overtime pay hourly wage shift salary",
    desc: "Calculate regular wages plus 1.5x overtime pay for freelancers & shift workers.",
    inputs: [
      { id: "rate", label: "Hourly Pay Rate", min: 0, max: 5000, step: 50, val: 0, isCurr: true },
      { id: "reg", label: "Regular Hours Worked", min: 0, max: 300, step: 1, val: 0, suffix: "Hrs" },
      { id: "ot", label: "Overtime Hours (1.5x)", min: 0, max: 150, step: 1, val: 0, suffix: "Hrs" }
    ],
    calc: (v, fmt) => {
      const regPay = v.rate * v.reg;
      const otPay = v.rate * 1.5 * v.ot;
      const total = regPay + otPay;
      return {
        primaryLabel: "Total Gross Earnings", primaryValue: fmt(total),
        subtext: `Regular: ${fmt(regPay)} + Overtime: ${fmt(otPay)}`,
        stats: [
          { label: "Regular Pay", val: fmt(regPay) },
          { label: "Overtime Pay (1.5x)", val: fmt(otPay) }
        ]
      };
    }
  },
  {
    id: 30, phase: "phase4", phaseTitle: "Phase 4: Students & Smart", icon: "🔐", name: "Password Generator & Check",
    keywords: "password generator strength security random key",
    desc: "Generate strong random passwords and test password crack-resistance strength.",
    inputs: [
      { id: "len", label: "Password Length", min: 0, max: 32, step: 1, val: 0, suffix: "Chars" },
      { id: "custom", label: "Or Type Password to Check Strength", type: "text", val: "" }
    ],
    calc: (v) => {
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*";
      let pwd = v.custom.trim();
      if (!pwd && v.len > 0) {
        for (let i = 0; i < v.len; i++) pwd += chars[Math.floor(Math.random() * chars.length)];
      }
      if (!pwd) return emptyState("Generated Password", "Set Length > 0", "Slide length above 0 or type a password");
      let score = "Weak ⚠️";
      if (pwd.length >= 12 && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score = "Ultra Strong 🛡️";
      else if (pwd.length >= 8) score = "Moderate ✅";
      return {
        primaryLabel: "Secure Password", primaryValue: pwd,
        subtext: `Security Strength: ${score}`,
        stats: [
          { label: "Length", val: pwd.length + " Characters" },
          { label: "Strength", val: score }
        ]
      };
    }
  }
];

function emptyState(label, val, sub) {
  return {
    primaryLabel: label,
    primaryValue: val,
    subtext: sub,
    stats: [
      { label: "Status", val: "Ready (Starts at 0)" },
      { label: "Mode", val: "Live Instant" }
    ],
    chart: null,
    schedule: null
  };
}

function formatMoney(num) {
  if (currentCurrency === 'INR') {
    return '₹ ' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(num);
  }
  return '$ ' + new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(num);
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.innerText = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2200);
}

function renderQuickChips() {
  const popularIds = [1, 4, 8, 11, 16, 23];
  document.getElementById('quickJumpChips').innerHTML = popularIds.map(id => {
    const idx = TOOLS_CONFIG.findIndex(t => t.id === id);
    const t = TOOLS_CONFIG[idx];
    return `<button class="quick-chip" onclick="loadTool(${idx})">${t.icon} ${t.name}</button>`;
  }).join('');
}

function renderSidebar(list = TOOLS_CONFIG) {
  const navList = document.getElementById('navList');
  navList.innerHTML = '';
  if (list.length === 0) {
    navList.innerHTML = `<li style="padding:16px; color:var(--text-muted); font-size:0.85rem; text-align:center;">No tools found</li>`;
    return;
  }
  let lastPhase = '';
  list.forEach((tool) => {
    if (tool.phaseTitle !== lastPhase && list.length > 10) {
      const div = document.createElement('li');
      div.className = 'phase-divider';
      div.innerText = tool.phaseTitle;
      navList.appendChild(div);
      lastPhase = tool.phaseTitle;
    }
    const idx = TOOLS_CONFIG.findIndex(t => t.id === tool.id);
    const isFav = savedFavs.includes(tool.id);
    const li = document.createElement('li');
    li.className = `nav-item ${idx === currentToolIndex ? 'active' : ''}`;
    li.innerHTML = `
      <div class="nav-item-left">
        <span>${tool.icon}</span>
        <span>${tool.id}. ${tool.name}</span>
      </div>
      ${isFav ? '<span style="color:#f59e0b; font-size:0.8rem;">★</span>' : ''}
    `;
    li.onclick = () => {
      loadTool(idx);
      if (window.innerWidth <= 768) closeAllDrawers();
    };
    navList.appendChild(li);
  });
}

// Global Search Dropdown
function handleGlobalSearch(query) {
  const dropdown = document.getElementById('searchDropdown');
  const q = query.trim().toLowerCase();
  if (!q) { dropdown.classList.remove('show'); return; }
  const matches = TOOLS_CONFIG.filter(t =>
    t.name.toLowerCase().includes(q) || t.phaseTitle.toLowerCase().includes(q) || (t.keywords && t.keywords.includes(q))
  );
  dropdown.innerHTML = matches.length === 0
    ? `<div style="padding:12px; color:var(--text-muted); font-size:0.85rem;">No tools matched "${query}"</div>`
    : matches.map(t => {
        const idx = TOOLS_CONFIG.findIndex(item => item.id === t.id);
        return `<div class="search-drop-item" onclick="selectFromGlobalSearch(${idx})">
          <span><strong>${t.icon} ${t.name}</strong></span>
          <small>${t.phaseTitle}</small>
        </div>`;
      }).join('');
  dropdown.classList.add('show');
}

function showSearchDropdown() {
  const val = document.getElementById('globalSearch').value;
  if (val.trim()) handleGlobalSearch(val);
}

function selectFromGlobalSearch(idx) {
  loadTool(idx);
  document.getElementById('searchDropdown').classList.remove('show');
  document.getElementById('globalSearch').value = '';
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.global-search-wrap')) {
    document.getElementById('searchDropdown').classList.remove('show');
  }
});

// Load Tool UI (All numeric fields start at 0)
function loadTool(index) {
  currentToolIndex = index;
  const tool = TOOLS_CONFIG[index];
  document.getElementById('activeCategoryBadge').innerText = tool.phaseTitle;

  const favBtn = document.getElementById('favHeaderBtn');
  const isFav = savedFavs.includes(tool.id);
  favBtn.className = `fav-toggle-btn ${isFav ? 'saved' : ''}`;
  favBtn.innerText = isFav ? '★ Pinned' : '☆ Pin';

  renderSidebar();

  const container = document.getElementById('toolContainer');
  container.classList.remove('animate-in');
  void container.offsetWidth;
  container.classList.add('animate-in');

  let html = `
    <div class="tool-header">
      <h1><span>${tool.icon}</span> ${tool.id}. ${tool.name}</h1>
      <p>${tool.desc}</p>
    </div>
  `;

  tool.inputs.forEach(inp => {
    if (inp.type === 'date') {
      html += `
        <div class="control-group">
          <div class="control-top"><label>${inp.label}</label></div>
          <input type="date" id="inp-${inp.id}" class="styled-text-input" value="${inp.val}" onchange="recalculate()">
        </div>
      `;
    } else if (inp.type === 'text') {
      html += `
        <div class="control-group">
          <div class="control-top"><label>${inp.label}</label></div>
          <input type="text" id="inp-${inp.id}" class="styled-text-input" placeholder="Type here..." value="${inp.val}" oninput="recalculate()">
        </div>
      `;
    } else if (inp.type === 'select') {
      html += `
        <div class="control-group">
          <div class="control-top"><label>${inp.label}</label></div>
          <select id="inp-${inp.id}" class="styled-select" onchange="recalculate()">
            ${inp.options.map(o => `<option value="${o.val}">${o.label}</option>`).join('')}
          </select>
        </div>
      `;
    } else {
      const prefix = inp.isCurr ? (currentCurrency === 'INR' ? '₹' : '$') : '';
      const suffix = inp.suffix || '';
      html += `
        <div class="control-group">
          <div class="control-top">
            <label>${inp.label}</label>
            <div class="val-box">
              ${prefix ? `<span>${prefix}</span>` : ''}
              <input type="number" id="num-${inp.id}" value="0" min="${inp.min}" max="${inp.max}" step="${inp.step}" oninput="syncFromNumber('${inp.id}')">
              ${suffix ? `<span>${suffix}</span>` : ''}
            </div>
          </div>
          <input type="range" id="rng-${inp.id}" value="0" min="${inp.min}" max="${inp.max}" step="${inp.step}" oninput="syncFromRange('${inp.id}')">
        </div>
      `;
    }
  });

  if (tool.id === 28) {
    html += `
      <div class="sci-grid">
        <button class="sci-btn op" onclick="appendSci('7')">7</button>
        <button class="sci-btn op" onclick="appendSci('8')">8</button>
        <button class="sci-btn op" onclick="appendSci('9')">9</button>
        <button class="sci-btn op" onclick="appendSci('/')">÷</button>
        <button class="sci-btn op" onclick="appendSci('4')">4</button>
        <button class="sci-btn op" onclick="appendSci('5')">5</button>
        <button class="sci-btn op" onclick="appendSci('6')">6</button>
        <button class="sci-btn op" onclick="appendSci('*')">×</button>
        <button class="sci-btn op" onclick="appendSci('1')">1</button>
        <button class="sci-btn op" onclick="appendSci('2')">2</button>
        <button class="sci-btn op" onclick="appendSci('3')">3</button>
        <button class="sci-btn op" onclick="appendSci('-')">−</button>
        <button class="sci-btn op" onclick="appendSci('0')">0</button>
        <button class="sci-btn op" onclick="appendSci('.')">.</button>
        <button class="sci-btn op" onclick="appendSci('+')">+</button>
        <button class="sci-btn op" onclick="appendSci('sqrt(')">√</button>
      </div>
    `;
  }

  container.innerHTML = html;
  recalculate();
}

function appendSci(token) {
  const box = document.getElementById('inp-expr');
  if (box) {
    box.value += token;
    recalculate();
  }
}

function syncFromRange(id) {
  document.getElementById(`num-${id}`).value = document.getElementById(`rng-${id}`).value;
  recalculate();
}

function syncFromNumber(id) {
  document.getElementById(`rng-${id}`).value = document.getElementById(`num-${id}`).value;
  recalculate();
}

function recalculate() {
  const tool = TOOLS_CONFIG[currentToolIndex];
  const values = {};

  tool.inputs.forEach(inp => {
    if (inp.type === 'date' || inp.type === 'text' || inp.type === 'select') {
      values[inp.id] = document.getElementById(`inp-${inp.id}`).value;
    } else {
      values[inp.id] = parseFloat(document.getElementById(`num-${inp.id}`).value) || 0;
    }
  });

  const res = tool.calc(values, formatMoney);

  document.getElementById('resPrimaryLabel').innerText = res.primaryLabel;
  document.getElementById('resPrimaryValue').innerText = res.primaryValue;
  document.getElementById('resSubtext').innerText = res.subtext;

  lastCalculatedSummary = {
    tool: `${tool.icon} ${tool.name}`,
    label: res.primaryLabel,
    value: res.primaryValue,
    details: res.subtext
  };

  document.getElementById('breakdownGrid').innerHTML = (res.stats || []).map(s => `
    <div class="metric-card">
      <small>${s.label}</small>
      <strong>${s.val}</strong>
    </div>
  `).join('');

  const chartWrapper = document.getElementById('chartWrapper');
  if (res.chart && res.chart.data.some(x => x > 0)) {
    chartWrapper.style.display = 'block';
    updateChart(res.chart.labels, res.chart.data);
  } else {
    chartWrapper.style.display = 'none';
  }

  const schedSec = document.getElementById('scheduleSection');
  if (res.schedule && res.schedule.rows.length > 0) {
    schedSec.style.display = 'block';
    document.getElementById('scheduleTitle').innerText = res.schedule.title;
    document.getElementById('scheduleSub').innerText = res.schedule.sub;
    document.getElementById('scheduleHead').innerHTML = `<tr>${res.schedule.headers.map(h => `<th>${h}</th>`).join('')}</tr>`;
    document.getElementById('scheduleBody').innerHTML = res.schedule.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('');
  } else {
    schedSec.style.display = 'none';
  }
}

function updateChart(labels, data) {
  const ctx = document.getElementById('resultChart').getContext('2d');
  if (chartInstance) chartInstance.destroy();
  chartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: ['#06b6d4', '#f59e0b', '#10b981'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } }
    }
  });
}

function toggleFavorite(index) {
  const id = TOOLS_CONFIG[index].id;
  savedFavs = savedFavs.includes(id) ? savedFavs.filter(x => x !== id) : [...savedFavs, id];
  localStorage.setItem('avr_30_favs', JSON.stringify(savedFavs));
  showToast(savedFavs.includes(id) ? '⭐ Pinned to Saved!' : 'Unpinned');
  loadTool(index);
}

function saveToHistory() {
  calcHistory.unshift({ ...lastCalculatedSummary, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
  if (calcHistory.length > 30) calcHistory.pop();
  localStorage.setItem('avr_30_history', JSON.stringify(calcHistory));
  renderHistory();
  showToast('💾 Saved to History!');
}

function renderHistory() {
  document.getElementById('historyCount').innerText = calcHistory.length;
  const list = document.getElementById('historyList');
  list.innerHTML = calcHistory.length === 0
    ? `<p style="color:var(--text-muted); font-size:0.85rem; text-align:center; margin-top:40px;">No saved results yet.</p>`
    : calcHistory.map(item => `
        <div class="history-card">
          <div class="history-card-top"><span>${item.tool}</span><span>${item.time}</span></div>
          <strong>${item.label}: ${item.value}</strong>
          <small>${item.details}</small>
        </div>
      `).join('');
}

function clearHistory() {
  calcHistory = [];
  localStorage.removeItem('avr_30_history');
  renderHistory();
  showToast('History cleared');
}

function filterTools(val) {
  const q = val.toLowerCase();
  renderSidebar(TOOLS_CONFIG.filter(t => t.name.toLowerCase().includes(q) || (t.keywords && t.keywords.includes(q))));
}

function filterCategory(cat, btn) {
  document.querySelectorAll('.cat-pill').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  if (cat === 'all') renderSidebar(TOOLS_CONFIG);
  else if (cat === 'fav') renderSidebar(TOOLS_CONFIG.filter(t => savedFavs.includes(t.id)));
  else renderSidebar(TOOLS_CONFIG.filter(t => t.phase === cat));
}

function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
  document.getElementById('themeToggle').innerText = isDark ? '☀️' : '🌙';
}

function toggleCurrency() {
  currentCurrency = currentCurrency === 'INR' ? 'USD' : 'INR';
  document.getElementById('currencyToggle').innerHTML = currentCurrency === 'INR'
    ? '<strong>₹</strong> <span class="hide-sm">INR</span>'
    : '<strong>$</strong> <span class="hide-sm">USD</span>';
  loadTool(currentToolIndex);
}

function copyResult() {
  const text = `${lastCalculatedSummary.tool} (AVR Tech Labs)\n${lastCalculatedSummary.label}: ${lastCalculatedSummary.value}\n${lastCalculatedSummary.details}`;
  navigator.clipboard.writeText(text);
  showToast('📋 Copied!');
}

function shareWhatsApp() {
  const text = `*${lastCalculatedSummary.tool}* — _AVR Tech Labs_\n*${lastCalculatedSummary.label}:* ${lastCalculatedSummary.value}\n${lastCalculatedSummary.details}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
}

function resetCurrentTool() {
  loadTool(currentToolIndex);
  showToast('↺ Reset to 0');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('overlay').classList.toggle('show');
}

function toggleHistory() {
  document.getElementById('historyDrawer').classList.toggle('open');
  document.getElementById('overlay').classList.toggle('show');
}

function closeAllDrawers() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('historyDrawer').classList.remove('open');
  document.getElementById('overlay').classList.remove('show');
}

function toggleScheduleTable() {
  const wrap = document.getElementById('scheduleTableWrap');
  const btn = document.getElementById('toggleTableBtn');
  const hidden = wrap.style.display === 'none';
  wrap.style.display = hidden ? 'block' : 'none';
  btn.innerText = hidden ? 'Hide Table ▲' : 'Show Table ▼';
}

// ================= HEARTFELT ENTRANCE VOICE ENGINE =================
function speakAnnouncement(text) {
  if (!voiceEnabled || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();

  const preferredVoice = voices.find(v =>
    v.lang.includes('en-IN') || v.name.includes('Natural') || v.name.includes('Google')
  );
  if (preferredVoice) utterance.voice = preferredVoice;

  utterance.lang = 'en-IN';
  utterance.rate = 0.93;
  utterance.pitch = 1.03;
  window.speechSynthesis.speak(utterance);
}

function triggerEntranceVoice() {
  const splash = document.getElementById('welcomeSplash');
  if (splash) splash.classList.add('hidden');

  if (!entranceSpoken) {
    entranceSpoken = true;
    speakAnnouncement(HEARTFELT_WELCOME);
  }
}

window.speechSynthesis.onvoiceschanged = () => {
  window.speechSynthesis.getVoices();
};

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    if (!entranceSpoken && 'speechSynthesis' in window) {
      const testUtterance = new SpeechSynthesisUtterance(HEARTFELT_WELCOME);
      testUtterance.lang = 'en-IN';
      testUtterance.rate = 0.93;
      testUtterance.pitch = 1.03;
      testUtterance.onstart = () => {
        entranceSpoken = true;
        const splash = document.getElementById('welcomeSplash');
        if (splash) splash.classList.add('hidden');
      };
      window.speechSynthesis.speak(testUtterance);
    }
  }, 400);
});

function toggleVoice() {
  voiceEnabled = !voiceEnabled;
  const btn = document.getElementById('voiceToggle');
  btn.innerText = voiceEnabled ? '🔊' : '🔇';
  if (!voiceEnabled && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  showToast(voiceEnabled ? '🔊 Voice Assistant On' : '🔇 Voice Muted');
}

document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
    e.preventDefault();
    document.getElementById('globalSearch').focus();
  }
});

// Boot App
renderQuickChips();
renderSidebar();
renderHistory();
loadTool(0);
