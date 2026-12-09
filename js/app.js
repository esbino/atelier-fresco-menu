/**
 * ATELIER FRESCO — Customer QR Menu Application
 * Loads flavor & brand data from ./data/flavors.json so administrators
 * can update flavors, descriptions, and allergens without touching UI code.
 */
(function () {
  'use strict';

  const DATA_URL = './data/flavors.json';

  const state = {
    data: null,
    activeFilter: 'all',
    filteredFlavors: [],
    activeModalIndex: -1,
    lastFocusedElement: null,
  };

  // DOM References
  const dom = {
    sampleBanner: document.getElementById('sample-banner'),
    sampleBannerText: document.getElementById('sample-banner-text'),
    brandTagline: document.getElementById('brand-tagline'),
    brandNameEn: document.getElementById('brand-name-en'),
    brandNameKo: document.getElementById('brand-name-ko'),
    brandSamplePill: document.getElementById('brand-sample-pill'),
    brandDailyNote: document.getElementById('brand-daily-note'),
    filterButtons: Array.from(document.querySelectorAll('.filter-pill')),
    activeSummary: document.getElementById('active-flavor-summary'),
    statusMessage: document.getElementById('status-message'),
    flavorGrid: document.getElementById('flavor-grid'),
    servingGrid: document.getElementById('serving-grid'),
    crossContaminationText: document.getElementById('cross-contamination-text'),
    footerBrandEn: document.getElementById('footer-brand-en'),
    storeSampleBadge: document.getElementById('store-sample-badge'),
    storeAddress: document.getElementById('store-address'),
    storeHours: document.getElementById('store-hours'),
    storeInstagram: document.getElementById('store-instagram'),
    storePhone: document.getElementById('store-phone'),
    footerUpdated: document.getElementById('footer-updated'),

    // Modal DOM
    modal: document.getElementById('flavor-modal'),
    modalCloseBtn: document.getElementById('modal-close-btn'),
    modalImage: document.getElementById('modal-image'),
    modalNumberBadge: document.getElementById('modal-number-badge'),
    modalSoldoutOverlay: document.getElementById('modal-soldout-overlay'),
    modalTags: document.getElementById('modal-tags'),
    modalNameKo: document.getElementById('modal-name-ko'),
    modalNameEn: document.getElementById('modal-name-en'),
    modalDescription: document.getElementById('modal-description'),
    modalOrigin: document.getElementById('modal-origin'),
    modalProfile: document.getElementById('modal-profile'),
    modalAllergenPills: document.getElementById('modal-allergen-pills'),
    modalAllergenDetail: document.getElementById('modal-allergen-detail'),
    modalPrevBtn: document.getElementById('modal-prev-btn'),
    modalNextBtn: document.getElementById('modal-next-btn'),
    modalPosition: document.getElementById('modal-position'),
  };

  function createFallbackSvgDataUri(nameKo) {
    const safeText = String(nameKo || 'GELATO').slice(0, 12);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="#efeae0"/><circle cx="300" cy="280" r="120" fill="#dfd7c8"/><text x="300" y="460" text-anchor="middle" fill="#6e675f" font-family="sans-serif" font-size="22">${safeText}</text></svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  function showStatus(message) {
    dom.statusMessage.textContent = message;
    dom.statusMessage.hidden = false;
  }

  function hideStatus() {
    dom.statusMessage.hidden = true;
    dom.statusMessage.textContent = '';
  }

  function renderBrandAndMeta(data) {
    const { meta, brand, servingOptions, storeInfo } = data;

    if (meta && meta.isSampleMenu) {
      dom.sampleBannerText.textContent = meta.sampleBannerText || 'SAMPLE MENU · 샘플 데이터입니다.';
      dom.sampleBanner.hidden = false;
    }

    if (brand) {
      dom.brandTagline.textContent = brand.tagline || '';
      dom.brandNameEn.textContent = brand.nameEn || 'GELATERIA';
      dom.brandNameKo.textContent = brand.nameKo || '';
      dom.brandDailyNote.textContent = brand.dailyNote || '';
      dom.crossContaminationText.textContent = brand.crossContaminationNotice || '';
      dom.footerBrandEn.textContent = brand.nameEn || 'GELATERIA';
      dom.brandSamplePill.hidden = !brand.isSample;
      document.title = `${brand.nameEn || 'GELATERIA'} · 오늘의 젤라또 QR 메뉴${brand.isSample ? ' (샘플)' : ''}`;
    }

    if (Array.isArray(servingOptions)) {
      dom.servingGrid.innerHTML = '';
      servingOptions.forEach((opt) => {
        const card = document.createElement('div');
        card.className = 'serving-card';

        const left = document.createElement('div');
        const nameKo = document.createElement('p');
        nameKo.className = 'serving-card__name-ko';
        nameKo.textContent = opt.nameKo;

        const nameEn = document.createElement('p');
        nameEn.className = 'serving-card__name-en';
        nameEn.textContent = opt.nameEn;

        left.append(nameKo, nameEn);

        const price = document.createElement('p');
        price.className = 'serving-card__price';
        price.textContent = opt.price;

        card.append(left, price);
        dom.servingGrid.appendChild(card);
      });
    }

    if (storeInfo) {
      dom.storeSampleBadge.hidden = !storeInfo.isSample;
      dom.storeAddress.textContent = storeInfo.address || '-';
      dom.storeHours.textContent = storeInfo.hours || '-';
      dom.storeInstagram.textContent = storeInfo.instagram || '-';
      dom.storePhone.textContent = storeInfo.phone || '-';
    }

    if (meta && meta.lastUpdated) {
      dom.footerUpdated.textContent = `Updated ${meta.lastUpdated}`;
    }
  }

  function updateFilterCounts(flavors) {
    const counts = {
      all: flavors.length,
      signature: flavors.filter((f) => f.isSignature).length,
      milk: flavors.filter((f) => f.category === 'milk').length,
      sorbet: flavors.filter((f) => f.category === 'sorbet' || f.isVegan).length,
    };

    Object.entries(counts).forEach(([key, count]) => {
      const el = document.querySelector(`[data-count="${key}"]`);
      if (el) el.textContent = String(count);
    });
  }

  function getFilteredFlavors() {
    const all = (state.data && Array.isArray(state.data.flavors)) ? state.data.flavors : [];
    switch (state.activeFilter) {
      case 'signature':
        return all.filter((f) => f.isSignature);
      case 'milk':
        return all.filter((f) => f.category === 'milk');
      case 'sorbet':
        return all.filter((f) => f.category === 'sorbet' || f.isVegan);
      default:
        return all;
    }
  }

  function createAllergenChip(label, isFree) {
    const span = document.createElement('span');
    span.className = `allergen-chip${isFree ? ' allergen-chip--free' : ''}`;
    span.textContent = label;
    return span;
  }

  function renderFlavorGrid() {
    const flavors = getFilteredFlavors();
    state.filteredFlavors = flavors;

    dom.activeSummary.textContent = `표시 중인 젤라또 ${flavors.length}종`;
    dom.flavorGrid.innerHTML = '';

    if (flavors.length === 0) {
      showStatus('선택한 카테고리에 해당하는 젤라또 플레이버가 없습니다.');
      return;
    }

    hideStatus();

    flavors.forEach((flavor, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `flavor-card${flavor.isSoldOut ? ' is-soldout' : ''}`;
      card.setAttribute('aria-label', `${flavor.nameKo} (${flavor.nameEn}) 상세 정보 열기`);
      card.dataset.flavorId = flavor.id;

      // 1:1 Media Wrapper
      const media = document.createElement('div');
      media.className = 'flavor-card__media';

      const img = document.createElement('img');
      img.className = 'flavor-card__img';
      img.src = flavor.image;
      img.alt = `${flavor.nameKo} 젤라또`;
      img.loading = idx < 4 ? 'eager' : 'lazy';
      img.decoding = 'async';
      img.addEventListener('error', () => {
        img.src = createFallbackSvgDataUri(flavor.nameKo);
      }, { once: true });

      const numBadge = document.createElement('span');
      numBadge.className = 'flavor-card__num';
      numBadge.textContent = flavor.number || String(idx + 1).padStart(2, '0');

      const badges = document.createElement('div');
      badges.className = 'flavor-card__badges';

      if (flavor.isSoldOut) {
        const b = document.createElement('span');
        b.className = 'card-badge card-badge--soldout';
        b.textContent = 'SOLD OUT';
        badges.appendChild(b);
      } else {
        if (flavor.isSignature) {
          const b = document.createElement('span');
          b.className = 'card-badge card-badge--signature';
          b.textContent = 'SIGNATURE';
          badges.appendChild(b);
        }
        if (flavor.isVegan) {
          const b = document.createElement('span');
          b.className = 'card-badge card-badge--vegan';
          b.textContent = 'VEGAN';
          badges.appendChild(b);
        }
      }

      media.append(img, numBadge, badges);

      // Card Body
      const body = document.createElement('div');
      body.className = 'flavor-card__body';

      const titleKo = document.createElement('h2');
      titleKo.className = 'flavor-card__title-ko';
      titleKo.textContent = flavor.nameKo;

      const titleEn = document.createElement('p');
      titleEn.className = 'flavor-card__title-en';
      titleEn.textContent = flavor.nameEn;

      const note = document.createElement('p');
      note.className = 'flavor-card__note';
      note.textContent = flavor.shortNote || flavor.description || '';

      const footer = document.createElement('div');
      footer.className = 'flavor-card__footer';

      const allergensWrap = document.createElement('div');
      allergensWrap.className = 'flavor-card__allergens';

      if (Array.isArray(flavor.allergens) && flavor.allergens.length > 0) {
        flavor.allergens.slice(0, 2).forEach((item) => {
          allergensWrap.appendChild(createAllergenChip(item, false));
        });
        if (flavor.allergens.length > 2) {
          allergensWrap.appendChild(createAllergenChip(`+${flavor.allergens.length - 2}`, false));
        }
      } else {
        allergensWrap.appendChild(createAllergenChip('알레르기 주요성분 없음', true));
      }

      const plusIcon = document.createElement('span');
      plusIcon.className = 'flavor-card__plus';
      plusIcon.setAttribute('aria-hidden', 'true');
      plusIcon.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>';

      footer.append(allergensWrap, plusIcon);
      body.append(titleKo, titleEn, note, footer);
      card.append(media, body);

      card.addEventListener('click', () => openModalByIndex(idx, card));
      dom.flavorGrid.appendChild(card);
    });
  }

  function renderProfileMeter(profile) {
    dom.modalProfile.innerHTML = '';
    const metrics = [
      { key: 'sweetness', label: '단맛' },
      { key: 'richness', label: '진함' },
      { key: 'freshness', label: '산뜻함' },
    ];

    metrics.forEach(({ key, label }) => {
      const value = Math.max(1, Math.min(5, Number(profile && profile[key]) || 3));
      const item = document.createElement('div');
      item.className = 'profile-item';

      const labelEl = document.createElement('span');
      labelEl.className = 'profile-item__label';
      labelEl.textContent = label;

      const dots = document.createElement('div');
      dots.className = 'profile-item__dots';
      dots.setAttribute('aria-label', `${label} 5점 중 ${value}점`);

      for (let i = 1; i <= 5; i += 1) {
        const dot = document.createElement('span');
        dot.className = `profile-dot${i <= value ? ' is-filled' : ''}`;
        dots.appendChild(dot);
      }

      item.append(labelEl, dots);
      dom.modalProfile.appendChild(item);
    });
  }

  function populateModal(index) {
    const flavor = state.filteredFlavors[index];
    if (!flavor) return;

    state.activeModalIndex = index;

    // 1:1 Detailed Photo
    dom.modalImage.src = flavor.image;
    dom.modalImage.alt = `${flavor.nameKo} (${flavor.nameEn}) 1:1 상세 사진`;
    dom.modalImage.onerror = () => {
      dom.modalImage.onerror = null;
      dom.modalImage.src = createFallbackSvgDataUri(flavor.nameKo);
    };

    dom.modalNumberBadge.textContent = flavor.number || String(index + 1).padStart(2, '0');
    dom.modalSoldoutOverlay.hidden = !flavor.isSoldOut;

    // Tags
    dom.modalTags.innerHTML = '';
    if (flavor.categoryLabel) {
      const t = document.createElement('span');
      t.className = 'modal-tag';
      t.textContent = flavor.categoryLabel;
      dom.modalTags.appendChild(t);
    }
    if (flavor.isSignature) {
      const t = document.createElement('span');
      t.className = 'modal-tag modal-tag--signature';
      t.textContent = 'SIGNATURE';
      dom.modalTags.appendChild(t);
    }
    if (flavor.isVegan) {
      const t = document.createElement('span');
      t.className = 'modal-tag modal-tag--vegan';
      t.textContent = 'VEGAN · 유제품 프리';
      dom.modalTags.appendChild(t);
    }
    if (flavor.isSample) {
      const t = document.createElement('span');
      t.className = 'modal-tag modal-tag--sample';
      t.textContent = '샘플 설명';
      dom.modalTags.appendChild(t);
    }

    dom.modalNameKo.textContent = flavor.nameKo;
    dom.modalNameEn.textContent = flavor.nameEn;
    dom.modalDescription.textContent = flavor.description || flavor.shortNote || '';
    dom.modalOrigin.textContent = flavor.originNote || '매장 문의';

    renderProfileMeter(flavor.tastingProfile);

    // Allergens
    dom.modalAllergenPills.innerHTML = '';
    if (Array.isArray(flavor.allergens) && flavor.allergens.length > 0) {
      flavor.allergens.forEach((item) => {
        dom.modalAllergenPills.appendChild(createAllergenChip(item, false));
      });
    } else {
      dom.modalAllergenPills.appendChild(createAllergenChip('주요 알레르기 유발 성분 없음', true));
    }

    dom.modalAllergenDetail.textContent =
      flavor.allergenDetail || '알레르기 유발 원재료 여부는 주문 전 직원에게 확인해 주세요.';

    const total = state.filteredFlavors.length;
    dom.modalPosition.textContent = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;

    const disableNav = total <= 1;
    dom.modalPrevBtn.disabled = disableNav;
    dom.modalNextBtn.disabled = disableNav;

    // Scroll modal content back to top when switching flavors
    const scrollContainers = dom.modal.querySelectorAll('.modal__body, .modal__content-col');
    scrollContainers.forEach((el) => {
      el.scrollTop = 0;
    });
  }

  function openModalByIndex(index, triggerEl) {
    state.lastFocusedElement = triggerEl || document.activeElement;
    populateModal(index);

    dom.modal.classList.add('is-open');
    dom.modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    requestAnimationFrame(() => {
      dom.modalCloseBtn.focus();
    });
  }

  function closeModal() {
    if (!dom.modal.classList.contains('is-open')) return;

    dom.modal.classList.remove('is-open');
    dom.modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    state.activeModalIndex = -1;

    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === 'function') {
      state.lastFocusedElement.focus();
    }
  }

  function stepModal(delta) {
    const total = state.filteredFlavors.length;
    if (total <= 1 || state.activeModalIndex < 0) return;
    const nextIndex = (state.activeModalIndex + delta + total) % total;
    populateModal(nextIndex);
  }

  function bindEvents() {
    // Filter buttons
    dom.filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextFilter = btn.dataset.filter || 'all';
        if (nextFilter === state.activeFilter) return;

        state.activeFilter = nextFilter;
        dom.filterButtons.forEach((b) => {
          const isActive = b === btn;
          b.classList.toggle('is-active', isActive);
          b.setAttribute('aria-selected', String(isActive));
        });

        renderFlavorGrid();
      });
    });

    // Modal close triggers
    dom.modal.querySelectorAll('[data-modal-close]').forEach((el) => {
      el.addEventListener('click', closeModal);
    });

    // Modal prev / next
    dom.modalPrevBtn.addEventListener('click', () => stepModal(-1));
    dom.modalNextBtn.addEventListener('click', () => stepModal(1));

    // Keyboard navigation inside modal
    document.addEventListener('keydown', (e) => {
      if (!dom.modal.classList.contains('is-open')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepModal(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepModal(1);
      }
    });
  }

  async function init() {
    bindEvents();
    showStatus('오늘의 젤라또 메뉴를 불러오는 중입니다...');

    try {
      const response = await fetch(`${DATA_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      state.data = data;

      renderBrandAndMeta(data);
      updateFilterCounts(data.flavors || []);
      renderFlavorGrid();
    } catch (err) {
      console.error('Failed to load menu data:', err);
      showStatus(
        '메뉴 데이터(data/flavors.json)를 불러오지 못했습니다. 로컬 웹 서버(start-server.bat 또는 serve.ps1)로 실행해 주세요.'
      );
    }
  }

  init();
})();
