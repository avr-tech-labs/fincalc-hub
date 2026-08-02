// Helper Function: Format Numbers to Indian Rupee (₹)
function formatINR(val) {
    if (isNaN(val)) return '₹0';
    return '₹' + Math.round(val).toLocaleString('en-IN');
}

// 1. SIP
function calculateSIP() {
    let P = parseFloat(document.getElementById('sipAmount').value);
    let i = parseFloat(document.getElementById('sipRate').value) / 12 / 100;
    let n = parseFloat(document.getElementById('sipYears').value) * 12;

    if (isNaN(P) || isNaN(i) || isNaN(n)) return;

    let totalVal = P * (((Math.pow(1 + i, n) - 1) / i) * (1 + i));
    let invested = P * n;
    let returns = totalVal - invested;

    document.getElementById('sipInvested').innerText = formatINR(invested);
    document.getElementById('sipReturns').innerText = formatINR(returns);
    document.getElementById('sipTotal').innerText = formatINR(totalVal);
    document.getElementById('sipResult').style.display = 'block';
}

// 2. EMI
function calculateEMI() {
    let P = parseFloat(document.getElementById('emiAmount').value);
    let r = parseFloat(document.getElementById('emiRate').value) / 12 / 100;
    let n = parseFloat(document.getElementById('emiYears').value) * 12;

    if (isNaN(P) || isNaN(r) || isNaN(n)) return;

    let emi = P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
    let totalPayment = emi * n;
    let totalInterest = totalPayment - P;

    document.getElementById('monthlyEMI').innerText = formatINR(emi);
    document.getElementById('emiInterest').innerText = formatINR(totalInterest);
    document.getElementById('emiTotal').innerText = formatINR(totalPayment);
    document.getElementById('emiResult').style.display = 'block';
}

// 3. Compound Interest
function calculateCI() {
    let P = parseFloat(document.getElementById('ciAmount').value);
    let r = parseFloat(document.getElementById('ciRate').value) / 100;
    let t = parseFloat(document.getElementById('ciYears').value);

    if (isNaN(P) || isNaN(r) || isNaN(t)) return;

    let totalVal = P * Math.pow((1 + r), t);
    let interest = totalVal - P;

    document.getElementById('ciEarned').innerText = formatINR(interest);
    document.getElementById('ciTotal').innerText = formatINR(totalVal);
    document.getElementById('ciResult').style.display = 'block';
}

// 4. GST
function calculateGST() {
    let amount = parseFloat(document.getElementById('gstAmount').value);
    let rate = parseFloat(document.getElementById('gstRate').value);

    if (isNaN(amount) || isNaN(rate)) return;

    let taxAmount = (amount * rate) / 100;
    let totalAmount = amount + taxAmount;

    document.getElementById('gstBase').innerText = formatINR(amount);
    document.getElementById('gstTax').innerText = formatINR(taxAmount);
    document.getElementById('gstTotal').innerText = formatINR(totalAmount);
    document.getElementById('gstResult').style.display = 'block';
}

// 5. Inflation
function calculateInflation() {
    let amount = parseFloat(document.getElementById('infAmount').value);
    let rate = parseFloat(document.getElementById('infRate').value) / 100;
    let years = parseFloat(document.getElementById('infYears').value);

    if (isNaN(amount) || isNaN(rate) || isNaN(years)) return;

    let futureCost = amount * Math.pow((1 + rate), years);

    document.getElementById('infTotal').innerText = formatINR(futureCost);
    document.getElementById('infResult').style.display = 'block';
}

// 6. Discount
function calculateDiscount() {
    let price = parseFloat(document.getElementById('discPrice').value);
    let discount = parseFloat(document.getElementById('discPercent').value);

    if (isNaN(price) || isNaN(discount)) return;

    let savings = (price * discount) / 100;
    let finalPrice = price - savings;

    document.getElementById('discSavings').innerText = formatINR(savings);
    document.getElementById('discFinal').innerText = formatINR(finalPrice);
    document.getElementById('discResult').style.display = 'block';
}

// 7. Simple Interest
function calculateSI() {
    let P = parseFloat(document.getElementById('siAmount').value);
    let R = parseFloat(document.getElementById('siRate').value);
    let T = parseFloat(document.getElementById('siYears').value);

    if (isNaN(P) || isNaN(R) || isNaN(T)) return;

    let interest = (P * R * T) / 100;
    let total = P + interest;

    document.getElementById('siEarned').innerText = formatINR(interest);
    document.getElementById('siTotal').innerText = formatINR(total);
    document.getElementById('siResult').style.display = 'block';
}

// 8. PPF Calculator
function calculatePPF() {
    let P = parseFloat(document.getElementById('ppfAmount').value);
    let r = parseFloat(document.getElementById('ppfRate').value) / 100;
    let n = parseFloat(document.getElementById('ppfYears').value);

    if (isNaN(P) || isNaN(r) || isNaN(n)) return;

    let totalVal = 0;
    let invested = P * n;

    for (let i = 0; i < n; i++) {
        totalVal = (totalVal + P) * (1 + r);
    }

    let interest = totalVal - invested;

    document.getElementById('ppfInvested').innerText = formatINR(invested);
    document.getElementById('ppfInterest').innerText = formatINR(interest);
    document.getElementById('ppfTotal').innerText = formatINR(totalVal);
    document.getElementById('ppfResult').style.display = 'block';
}

// 9. FD Calculator
function calculateFD() {
    let P = parseFloat(document.getElementById('fdAmount').value);
    let r = parseFloat(document.getElementById('fdRate').value) / 100;
    let t = parseFloat(document.getElementById('fdYears').value);

    if (isNaN(P) || isNaN(r) || isNaN(t)) return;

    let maturity = P * Math.pow((1 + r / 4), (4 * t));
    let interest = maturity - P;

    document.getElementById('fdInterest').innerText = formatINR(interest);
    document.getElementById('fdTotal').innerText = formatINR(maturity);
    document.getElementById('fdResult').style.display = 'block';
}

// 10. RD Calculator
function calculateRD() {
    let P = parseFloat(document.getElementById('rdAmount').value);
    let r = parseFloat(document.getElementById('rdRate').value) / 100;
    let n = parseFloat(document.getElementById('rdMonths').value);

    if (isNaN(P) || isNaN(r) || isNaN(n)) return;

    let totalInvested = P * n;
    let totalVal = 0;

    for (let i = n; i >= 1; i--) {
        totalVal += P * Math.pow((1 + r / 4), (4 * (i / 12)));
    }

    let interest = totalVal - totalInvested;

    document.getElementById('rdInvested').innerText = formatINR(totalInvested);
    document.getElementById('rdInterest').innerText = formatINR(interest);
    document.getElementById('rdTotal').innerText = formatINR(totalVal);
    document.getElementById('rdResult').style.display = 'block';
}

// 11. SWP Calculator
function calculateSWP() {
    let corpus = parseFloat(document.getElementById('swpInvestment').value);
    let withdrawal = parseFloat(document.getElementById('swpWithdrawal').value);
    let rate = parseFloat(document.getElementById('swpRate').value) / 12 / 100;
    let years = parseFloat(document.getElementById('swpYears').value);

    if (isNaN(corpus) || isNaN(withdrawal) || isNaN(rate) || isNaN(years)) return;

    let months = years * 12;
    let totalWithdrawn = withdrawal * months;

    for (let m = 0; m < months; m++) {
        corpus = (corpus - withdrawal) * (1 + rate);
    }

    document.getElementById('swpWithdrawn').innerText = formatINR(totalWithdrawn);
    document.getElementById('swpBalance').innerText = formatINR(Math.max(0, corpus));
    document.getElementById('swpResult').style.display = 'block';
}

// 12. NPS Calculator (FIXED)
function calculateNPS() {
    let P = parseFloat(document.getElementById('npsAmount').value);
    let r = parseFloat(document.getElementById('npsRate').value) / 12 / 100;
    let currentAge = parseFloat(document.getElementById('npsAge').value);

    if (isNaN(P) || isNaN(r) || isNaN(currentAge) || currentAge >= 60) {
        alert("Please enter a valid age under 60.");
        return;
    }

    let n = (60 - currentAge) * 12;
    let totalVal = P * (((Math.pow(1 + r, n) - 1) / r) * (1 + r));
    let invested = P * n;

    document.getElementById('npsInvested').innerText = formatINR(invested);
    document.getElementById('npsCorpus').innerText = formatINR(totalVal);
    document.getElementById('npsResult').style.display = 'block';
}

// 13. Gratuity Calculator
function calculateGratuity() {
    let salary = parseFloat(document.getElementById('gratSalary').value);
    let tenure = parseFloat(document.getElementById('gratTenure').value);

    if (isNaN(salary) || isNaN(tenure) || tenure < 5) {
        alert("Minimum 5 years of service required for Gratuity!");
        return;
    }

    let gratuity = (salary * tenure * 15) / 26;

    document.getElementById('gratTotal').innerText = formatINR(gratuity);
    document.getElementById('gratResult').style.display = 'block';
}

// 14. Tax Estimator
function calculateTax() {
    let income = parseFloat(document.getElementById('taxIncome').value);
    if (isNaN(income)) return;

    let taxable = Math.max(0, income - 75000);
    let tax = 0;

    if (taxable <= 700000) {
        tax = 0;
    } else {
        if (taxable > 300000) tax += Math.min(taxable - 300000, 400000) * 0.05;
        if (taxable > 700000) tax += Math.min(taxable - 700000, 300000) * 0.10;
        if (taxable > 1000000) tax += Math.min(taxable - 1000000, 200000) * 0.15;
        if (taxable > 1200000) tax += Math.min(taxable - 1200000, 300000) * 0.20;
        if (taxable > 1500000) tax += (taxable - 1500000) * 0.30;
        tax = tax * 1.04;
    }

    document.getElementById('taxableIncome').innerText = formatINR(taxable);
    document.getElementById('taxPayable').innerText = formatINR(tax);
    document.getElementById('taxResult').style.display = 'block';
}

// 15. Crypto Profit/Loss
function calculateCrypto() {
    let buy = parseFloat(document.getElementById('cryptoBuy').value);
    let sell = parseFloat(document.getElementById('cryptoSell').value);
    let qty = parseFloat(document.getElementById('cryptoQty').value);

    if (isNaN(buy) || isNaN(sell) || isNaN(qty)) return;

    let invested = buy * qty;
    let profit = (sell - buy) * qty;

    document.getElementById('cryptoInvestment').innerText = formatINR(invested);
    document.getElementById('cryptoProfit').innerText = formatINR(profit);
    document.getElementById('cryptoResult').style.display = 'block';
}

// 16. Break-Even
function calculateBreakEven() {
    let fixed = parseFloat(document.getElementById('fixedCost').value);
    let price = parseFloat(document.getElementById('priceUnit').value);
    let variable = parseFloat(document.getElementById('variableCost').value);

    if (isNaN(fixed) || isNaN(price) || isNaN(variable) || price <= variable) {
        alert("Price per unit must be greater than Variable Cost!");
        return;
    }

    let units = fixed / (price - variable);

    document.getElementById('beUnits').innerText = Math.ceil(units).toLocaleString('en-IN') + ' Units';
    document.getElementById('beResult').style.display = 'block';
}