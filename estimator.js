// Service area + hourly-rate estimator (#estimate section)
//
// ┌──────────────────────────────────────────────────────────────────┐
// │ EDIT RATES HERE. All prices in CAD, before tax.                  │
// │ Rates set 2026-11 from local market pricing. Region-to-region    │
// │ hours are still rough guesses; confirm against real jobs.        │
// └──────────────────────────────────────────────────────────────────┘
var ESTIMATOR_CONFIG = {
  hourlyRate: 129,      // $/hr, truck + operator
  minimumHours: 2,      // billed minimum per job
  rangeSpread: 0.15,    // show the estimate as ±15%
  maxPayloadKg: 3600,   // legal payload ceiling (see README); do not raise

  regions: {
    metro:    'Metro Vancouver',
    fraser:   'Fraser Valley',
    seatosky: 'Sea-to-Sky Corridor',
    interior: 'Southern Interior'
  },

  // Typical hours on the clock for a move between two regions
  // (order doesn't matter: metro→fraser is the same as fraser→metro).
  typicalHours: {
    'metro-metro': 2,
    'fraser-fraser': 2.5,
    'seatosky-seatosky': 3,
    'interior-interior': 4,
    'fraser-metro': 3,
    'metro-seatosky': 4,
    'fraser-seatosky': 5,
    'interior-metro': 8,
    'fraser-interior': 7,
    'interior-seatosky': 9
  },

  // Surcharge on labour for timing. 0 = no surcharge.
  timing: [
    { id: 'standard', label: 'Scheduled, weekday business hours', surcharge: 0 },
    { id: 'sameday',  label: 'Same-day',                          surcharge: 0.15 },
    { id: 'after',    label: 'Evening / weekend',                 surcharge: 0.25 }
  ]
};

(function () {
  var C = ESTIMATOR_CONFIG;
  var form = document.getElementById('estimator');
  if (!form) return;

  var $ = function (id) { return document.getElementById(id); };
  var from = $('est-from'), to = $('est-to'), timing = $('est-timing');
  var hours = $('est-hours'), weight = $('est-weight');
  var money = function (n) {
    return '$' + Math.round(n).toLocaleString('en-CA');
  };

  Object.keys(C.regions).forEach(function (k) {
    from.add(new Option(C.regions[k], k));
    to.add(new Option(C.regions[k], k));
  });
  C.timing.forEach(function (t) {
    var label = t.label + (t.surcharge ? ' (+' + Math.round(t.surcharge * 100) + '%)' : '');
    timing.add(new Option(label, t.id));
  });

  function typicalHours() {
    var key = [from.value, to.value].sort().join('-');
    return C.typicalHours[key] || C.minimumHours;
  }

  // Highlight selected regions in the service-area list
  function highlightRegions() {
    var items = document.querySelectorAll('#area-list [data-region]');
    for (var i = 0; i < items.length; i++) {
      var r = items[i].getAttribute('data-region');
      items[i].classList.toggle('active', r === from.value || r === to.value);
    }
  }

  var summary = '';

  function row(dl, term, value) {
    var dt = document.createElement('dt'); dt.textContent = term;
    var dd = document.createElement('dd'); dd.textContent = value;
    dl.appendChild(dt); dl.appendChild(dd);
  }

  function calculate() {
    highlightRegions();
    var warn = $('est-warn'), dl = $('est-breakdown'), useBtn = $('est-use');
    var kg = parseFloat(weight.value);
    var entered = parseFloat(hours.value) || 0;
    var billed = Math.max(entered, C.minimumHours);
    var t = C.timing.filter(function (x) { return x.id === timing.value; })[0];

    dl.textContent = '';
    warn.hidden = true;

    if (kg > C.maxPayloadKg) {
      $('est-total').textContent = 'Over deck limit';
      warn.textContent = 'At ' + kg.toLocaleString('en-CA') + ' kg this load is over our ' +
        C.maxPayloadKg.toLocaleString('en-CA') + ' kg legal payload, so we can’t haul it. Call us if you’re unsure of the weight.';
      warn.hidden = false;
      useBtn.disabled = true;
      summary = '';
      return;
    }
    useBtn.disabled = false;

    var labour = billed * C.hourlyRate;
    var extra = labour * t.surcharge;
    var total = labour + extra;
    var lo = total * (1 - C.rangeSpread), hi = total * (1 + C.rangeSpread);

    $('est-total').textContent = money(lo) + ' – ' + money(hi);
    row(dl, billed + ' hr × ' + money(C.hourlyRate) + '/hr', money(labour));
    if (extra) row(dl, t.label + ' surcharge', money(extra));
    row(dl, 'Base estimate', money(total));

    if (entered < C.minimumHours) {
      warn.textContent = C.minimumHours + '-hour minimum applied.';
      warn.hidden = false;
    }

    summary = C.regions[from.value] + ' → ' + C.regions[to.value] +
      ' | ' + t.label + ' | ' + billed + ' hr' +
      (kg ? ' | ~' + kg + ' kg' : '') +
      ' | Est. ' + money(lo) + '–' + money(hi) + ' (base ' + money(total) + ')';
  }

  function regionChanged() {
    hours.value = typicalHours();
    calculate();
  }

  from.addEventListener('change', regionChanged);
  to.addEventListener('change', regionChanged);
  timing.addEventListener('change', calculate);
  hours.addEventListener('input', calculate);
  weight.addEventListener('input', calculate);
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  // Carry the estimate into the Netlify quote form
  $('est-use').addEventListener('click', function () {
    if (!summary) return;
    $('estimate-summary').value = summary;
    var box = $('form-estimate');
    box.textContent = 'Your estimate: ' + summary;
    box.hidden = false;

    var fill = function (id, val) { var el = $(id); if (el && !el.value && val) el.value = val; };
    fill('weight', weight.value);
    fill('pickup', C.regions[from.value]);
    fill('dropoff', C.regions[to.value]);

    document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
    setTimeout(function () { $('name').focus({ preventScroll: true }); }, 600);
  });

  regionChanged();
})();
