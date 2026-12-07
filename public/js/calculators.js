/* ============================================================
   SOLARKITS — CALCULATORS
   - Solar savings + kit recommendation (#solarCalc)
   - Monthly payment estimator (#paymentCalc)
   Assumptions are printed on the page and kept here in one place.
   ============================================================ */

(function () {
  'use strict';

  var RATE_DEFAULT = 9.15;          // cents / kWh, US average
  var PRODUCTION_PER_KW = 1400;     // kWh per kW per year, moderate sun
  var DEGRADATION = 0.005;          // 0.5% per year
  var ESCALATION = 0.025;           // 2.5% utility rate growth
  var CO2_LB_PER_KWH = 0.81;        // lb CO2 avoided per kWh

  var money = function (n) {
    return '$' + Math.round(n).toLocaleString('en-US');
  };
  var number = function (n, digits) {
    return Number(n).toLocaleString('en-US', {
      minimumFractionDigits: digits || 0,
      maximumFractionDigits: digits || 0
    });
  };

  var KITS = [
    { slug: '3kw-starter', name: '3kW Starter Solar Kit', kw: 3, price: 4500 },
    { slug: '5kw-basic', name: '5kW Basic Home Solar', kw: 5, price: 6250 },
    { slug: '7kw-standard', name: '7kW Standard Home Solar', kw: 7, price: 8000 },
    { slug: '8kw-complete', name: '8kW Complete Home Solar', kw: 8, price: 9250 },
    { slug: '10kw-premium', name: '10kW Premium Home Solar', kw: 10, price: 11500 },
    { slug: '12kw-whole-home', name: '12kW Whole Home Solar', kw: 12, price: 13500 },
    { slug: '15kw-luxury', name: '15kW Luxury Solar + 2 Batteries', kw: 15, price: 19500 },
    { slug: '20kw-commercial', name: '20kW Commercial Solar', kw: 20, price: 21500 }
  ];

  function nearestKit(sizeKw) {
    if (sizeKw > 20) return null;
    var best = KITS[0];
    var bestScore = Infinity;
    KITS.forEach(function (kit) {
      // Prefer a kit that covers the need, then the closest size.
      var score = Math.abs(kit.kw - sizeKw) + (kit.kw < sizeKw ? 2 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = kit;
      }
    });
    return best;
  }

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function initSolarCalculator() {
    var form = document.getElementById('solarCalc');
    if (!form) return;

    var bill = document.getElementById('calcBill');
    var billOut = document.getElementById('calcBillOut');
    var rate = document.getElementById('calcRate');
    var sun = document.getElementById('calcSun');
    var credit = document.getElementById('calcCredit');

    var run = function () {
      var monthlyBill = Math.max(0, parseFloat(bill.value) || 0);
      var rateCents = Math.max(1, parseFloat(rate.value) || RATE_DEFAULT);
      var sunFactor = parseFloat(sun.value) || 1;
      var localCredit = Math.max(0, parseFloat(credit.value) || 0);

      if (billOut) billOut.textContent = '$' + number(monthlyBill);

      var annualBill = monthlyBill * 12;
      var annualKwh = annualBill / (rateCents / 100);
      var sizeKw = annualKwh / (PRODUCTION_PER_KW * sunFactor);
      var kit = nearestKit(sizeKw);

      var systemKw = kit ? kit.kw : Math.max(1, Math.round(sizeKw));
      var price = kit ? kit.price : Math.round(systemKw * 2600);
      var production = systemKw * PRODUCTION_PER_KW * sunFactor;
      var annualSavings = Math.min(production * (rateCents / 100), annualBill);
      var netCost = Math.max(0, price - localCredit);
      var payback = annualSavings > 0 ? netCost / annualSavings : 0;

      // 25-year savings with rate escalation and panel degradation.
      var twentyFive = 0;
      var savings = annualSavings;
      for (var year = 0; year < 25; year++) {
        twentyFive += savings * Math.pow(1 - DEGRADATION, year);
        savings *= 1 + ESCALATION;
      }
      twentyFive = twentyFive - netCost;

      var co2 = (production * CO2_LB_PER_KWH) / 2000;
      var utility25 = annualBill * 25;

      setText('recSize', number(sizeKw, 1) + ' kW');
      setText('recName', kit ? kit.name : 'Custom system');
      setText('recPrice', money(price));
      setText('recProduction', number(production) + ' kWh');
      setText('recSavings', money(annualSavings));
      setText('recPayback', payback > 0 ? payback.toFixed(1) + ' yrs' : '—');
      setText('rec25', money(twentyFive));
      setText('recCO2', number(co2, 1) + ' tons');
      setText('recOffset', Math.round((annualSavings / Math.max(annualBill, 1)) * 100) + '%');

      var link = document.getElementById('recLink');
      if (link) {
        link.href = kit ? 'kit-' + kit.slug + '.html' : 'contact.html?kit=custom-system';
        link.innerHTML = (kit ? 'View this kit' : 'Request a custom design') +
          ' <span class="icon icon--arrow" aria-hidden="true"></span>';
      }

      var barS = document.getElementById('barSolar');
      var barU = document.getElementById('barUtility');
      var max = Math.max(netCost, utility25, 1);
      if (barS) barS.style.width = Math.max(4, (netCost / max) * 100) + '%';
      if (barU) barU.style.width = Math.max(4, (utility25 / max) * 100) + '%';
      setText('barSolarLabel', money(netCost));
      setText('barUtilityLabel', money(utility25));

      var note = document.getElementById('calcNote');
      if (note) {
        note.textContent = sizeKw > 20
          ? 'Your usage is larger than our 20kW catalogue kit. The estimate uses a custom design at $1.30/W; request a design for an itemised quote.'
          : 'Estimate uses ' + number(PRODUCTION_PER_KW) + ' kWh per kW per year, ' + number(rateCents, 1) + '¢/kWh and ' +
            Math.round(sunFactor * 100) + '% sun exposure. Your utility’s export rules and fixed charges will change the result.';
      }
    };

    form.addEventListener('input', run);
    form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    run();
  }

  function initPaymentCalculator() {
    var amount = document.getElementById('payAmount');
    if (!amount) return;

    var term = document.getElementById('payTerm');
    var apr = document.getElementById('payApr');
    var amountOut = document.getElementById('payAmountOut');

    var run = function () {
      var principal = Math.max(0, parseFloat(amount.value) || 0);
      var months = parseInt(term.value, 10) || 60;
      var annualRate = Math.max(0, parseFloat(apr.value) || 0) / 100;
      var monthlyRate = annualRate / 12;

      if (amountOut) amountOut.textContent = '$' + number(principal);

      var payment = monthlyRate === 0
        ? principal / months
        : (principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));

      var total = payment * months;
      var interest = total - principal;

      setText('payMonthly', '$' + number(payment));
      setText('payTotal', '$' + number(total));
      setText('payInterest', '$' + number(interest));
      setText('payTermLabel', months + ' months');
    };

    [amount, term, apr].forEach(function (el) {
      el.addEventListener('input', run);
      el.addEventListener('change', run);
    });
    run();
  }

  function init() {
    initSolarCalculator();
    initPaymentCalculator();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
