// ============================================================
// SOLARKIT CENTRAL — COMPONENT SHOP FILTERS
// Category chips, search and price sort on shop.html.
// ============================================================

document.addEventListener('DOMContentLoaded', function () {
  var grid = document.getElementById('shopGrid');
  if (!grid) return;

  var cards = Array.prototype.slice.call(grid.querySelectorAll('[data-category]'));
  var search = document.getElementById('shopSearch');
  var sort = document.getElementById('shopSort');
  var count = document.getElementById('shopCount');
  var chips = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  var activeFilter = 'All';

  function apply() {
    var term = (search && search.value.trim().toLowerCase()) || '';
    var visible = 0;

    cards.forEach(function (card) {
      var category = card.getAttribute('data-category');
      var haystack = (card.getAttribute('data-name') + ' ' + category + ' ' + (card.getAttribute('data-brand') || '')).toLowerCase();
      var matchCategory = activeFilter === 'All' || category === activeFilter;
      var matchTerm = !term || haystack.indexOf(term) !== -1;
      var show = matchCategory && matchTerm;
      card.hidden = !show;
      if (show) visible++;
    });

    if (count) count.textContent = visible + (visible === 1 ? ' product' : ' products');
  }

  function sortCards() {
    if (!sort) return;
    var mode = sort.value;
    var sorted = cards.slice().sort(function (a, b) {
      if (mode === 'price-asc') return Number(a.getAttribute('data-price')) - Number(b.getAttribute('data-price'));
      if (mode === 'price-desc') return Number(b.getAttribute('data-price')) - Number(a.getAttribute('data-price'));
      return a.getAttribute('data-name').localeCompare(b.getAttribute('data-name'));
    });
    sorted.forEach(function (card) { grid.appendChild(card); });
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      activeFilter = chip.getAttribute('data-filter');
      chips.forEach(function (other) {
        var on = other === chip;
        other.classList.toggle('is-active', on);
        other.setAttribute('aria-pressed', String(on));
      });
      apply();
    });
  });

  if (search) search.addEventListener('input', apply);
  if (sort) sort.addEventListener('change', function () { sortCards(); apply(); });

  apply();
});
