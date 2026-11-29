// ============================================================
// SOLARKIT CENTRAL — QUOTE BASKET
// Stores selected kits and components in localStorage so a
// visitor can build a list and send it with the quote form.
// No payment is taken here: the site is quote-based.
// ============================================================

(function () {
  var KEY = 'skQuoteBasket';
  var MAX_QTY = 99;

  function read() {
    try {
      var parsed = JSON.parse(window.localStorage.getItem(KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function write(items) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(items));
    } catch (error) {
      /* storage can be blocked; the page still works without it */
    }
    renderCount();
  }

  function money(value) {
    return '$' + Number(value || 0).toLocaleString('en-US');
  }

  function basketTotal(items) {
    return items.reduce(function (sum, item) {
      return sum + Number(item.price || 0) * Number(item.qty || 1);
    }, 0);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderCount() {
    var count = read().reduce(function (sum, item) {
      return sum + Number(item.qty || 1);
    }, 0);

    document.querySelectorAll('[data-quote-count]').forEach(function (el) {
      el.textContent = count;
      el.classList.toggle('has-items', count > 0);
    });

    document.querySelectorAll('[data-quote-count-label]').forEach(function (el) {
      el.textContent = count === 1 ? '1 item' : count + ' items';
    });
  }

  function toast(message) {
    var existing = document.querySelector('.quote-toast');
    if (existing) existing.remove();

    var el = document.createElement('div');
    el.className = 'quote-toast';
    el.setAttribute('role', 'status');
    el.innerHTML = escapeHtml(message) + ' <a href="cart.html">View list</a>';
    document.body.appendChild(el);

    window.setTimeout(function () {
      el.classList.add('is-leaving');
      window.setTimeout(function () { el.remove(); }, 350);
    }, 3200);
  }

  function add(item, options) {
    options = options || {};
    var items = read();
    var match = items.filter(function (entry) { return entry.id === item.id; })[0];

    if (match) {
      if (options.once) return;
      match.qty = Math.min(MAX_QTY, Number(match.qty || 1) + 1);
    } else {
      items.push({
        id: item.id,
        name: item.name,
        price: Number(item.price || 0),
        meta: item.meta || '',
        url: item.url || '',
        qty: 1
      });
    }

    write(items);
    if (!options.silent) toast(item.name + ' added to your quote list.');
  }

  function itemFrom(button) {
    return {
      id: button.getAttribute('data-id'),
      name: button.getAttribute('data-name'),
      price: button.getAttribute('data-price'),
      meta: button.getAttribute('data-meta'),
      url: button.getAttribute('data-url')
    };
  }

  function remove(id) {
    write(read().filter(function (item) { return item.id !== id; }));
    renderCart();
    renderCount();
  }

  function setQty(id, qty) {
    var items = read();
    items.forEach(function (item) {
      if (item.id === id) item.qty = Math.max(1, Math.min(MAX_QTY, qty));
    });
    write(items);
    renderCart();
  }

  /* ------------------------------------------------------ cart page */
  function renderCart() {
    var list = document.getElementById('basketList');
    var empty = document.getElementById('basketEmpty');
    var summary = document.getElementById('basketSummary');
    if (!list) return;

    var items = read();
    list.innerHTML = '';

    if (!items.length) {
      if (empty) empty.hidden = false;
      if (summary) summary.hidden = true;
      return;
    }

    if (empty) empty.hidden = true;
    if (summary) summary.hidden = false;

    items.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'basket-row';
      row.innerHTML =
        '<div class="basket-main">' +
          '<p class="basket-name">' + escapeHtml(item.name) + '</p>' +
          '<p class="basket-meta">' + escapeHtml(item.meta || '') + '</p>' +
        '</div>' +
        '<div class="basket-qty">' +
          '<button type="button" data-basket-minus aria-label="Decrease quantity">−</button>' +
          '<span>' + Number(item.qty || 1) + '</span>' +
          '<button type="button" data-basket-plus aria-label="Increase quantity">+</button>' +
        '</div>' +
        '<div class="basket-price">' + (item.price ? money(item.price * Number(item.qty || 1)) : 'Quote') + '</div>' +
        '<button type="button" class="basket-remove" data-basket-remove aria-label="Remove ' + escapeHtml(item.name) + '">Remove</button>';

      row.querySelector('[data-basket-minus]').addEventListener('click', function () {
        setQty(item.id, Number(item.qty || 1) - 1);
      });
      row.querySelector('[data-basket-plus]').addEventListener('click', function () {
        setQty(item.id, Number(item.qty || 1) + 1);
      });
      row.querySelector('[data-basket-remove]').addEventListener('click', function () {
        remove(item.id);
      });

      list.appendChild(row);
    });

    var totalEl = document.querySelector('[data-basket-total]');
    if (totalEl) totalEl.textContent = money(basketTotal(filterPriced(items)));

    var countEl = document.querySelector('[data-basket-count]');
    if (countEl) {
      var n = items.reduce(function (sum, item) { return sum + Number(item.qty || 1); }, 0);
      countEl.textContent = n === 1 ? '1 item' : n + ' items';
    }
  }

  function filterPriced(items) {
    return items.filter(function (item) { return Number(item.price) > 0; });
  }

  /* ------------------------------------------------ contact prefill */
  function prefillContact() {
    var field = document.getElementById('quoteItems');
    var preview = document.querySelector('[data-quote-summary]');
    if (!field) return;

    var items = read();
    if (!items.length) return;

    field.value = items
      .map(function (item) {
        return Number(item.qty || 1) + ' x ' + item.name + (item.price ? ' (' + money(item.price) + ' each)' : '');
      })
      .join('\n');

    if (preview) {
      preview.hidden = false;
      preview.innerHTML =
        '<p class="basket-preview-title">Items on your quote list</p>' +
        '<ul>' +
        items.map(function (item) {
          return '<li>' + Number(item.qty || 1) + ' × ' + escapeHtml(item.name) +
            (item.price ? ' — <strong>' + money(item.price * Number(item.qty || 1)) + '</strong>' : '') + '</li>';
        }).join('') +
        '</ul>' +
        '<p class="basket-preview-note">Remove items on the <a href="cart.html">quote list</a> page.</p>';
    }
  }

  /* -------------------------------------------------------- wiring */
  document.addEventListener('click', function (event) {
    /* "Request a quote" on a product page: put that page's product on the
       list, then open the quote form so it is already attached. Re-clicking
       must not bump the quantity, hence once + silent. */
    var goButton = event.target.closest('[data-quote-go]');
    if (goButton) {
      event.preventDefault();
      var sku = goButton.getAttribute('data-quote-go');
      var source = sku
        ? document.querySelector('[data-quote-add][data-id="' + sku + '"]')
        : null;
      if (source) add(itemFrom(source), { once: true, silent: true });
      window.location.href = goButton.getAttribute('href') || 'contact.html';
      return;
    }

    var addButton = event.target.closest('[data-quote-add]');
    if (addButton) {
      event.preventDefault();
      add(itemFrom(addButton));
      return;
    }

    if (event.target.closest('[data-basket-clear]')) {
      write([]);
      renderCart();
    }
  });

  /* The quote form fires this once a request has actually been sent, so the
     badge and the form preview stop showing a list that was already sent. */
  document.addEventListener('sk:quote-sent', function () {
    write([]);

    var field = document.getElementById('quoteItems');
    if (field) field.value = '';

    var preview = document.querySelector('[data-quote-summary]');
    if (preview) {
      preview.hidden = true;
      preview.innerHTML = '';
    }
  });

  document.addEventListener('DOMContentLoaded', function () {
    renderCount();
    renderCart();
    prefillContact();
  });
})();
