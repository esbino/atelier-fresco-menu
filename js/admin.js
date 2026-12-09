/**
 * ATELIER FRESCO — Simple Menu Admin Tool
 * Reads and updates ./data/flavors.json directly (via serve.ps1 /api/save-menu)
 * or exports a clean flavors.json file for static hosting deployment.
 */
(function () {
  'use strict';

  const DATA_URL = './data/flavors.json';
  let menuData = null;

  const toastEl = document.getElementById('admin-toast');
  const listEl = document.getElementById('flavor-editor-list');
  const countEl = document.getElementById('flavor-count');

  const fields = {
    isSampleMenu: document.getElementById('field-is-sample-menu'),
    brandEn: document.getElementById('field-brand-en'),
    brandKo: document.getElementById('field-brand-ko'),
    brandTagline: document.getElementById('field-brand-tagline'),
    lastUpdated: document.getElementById('field-last-updated'),
    dailyNote: document.getElementById('field-daily-note'),
    crossNotice: document.getElementById('field-cross-notice'),
    storeAddress: document.getElementById('field-store-address'),
    storeHours: document.getElementById('field-store-hours'),
    storeInstagram: document.getElementById('field-store-instagram'),
    storePhone: document.getElementById('field-store-phone'),
  };

  function showToast(msg, isError = false) {
    toastEl.textContent = msg;
    toastEl.classList.toggle('is-error', isError);
    toastEl.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function bindGlobalFields() {
    fields.isSampleMenu.checked = Boolean(menuData.meta && menuData.meta.isSampleMenu);
    fields.brandEn.value = (menuData.brand && menuData.brand.nameEn) || '';
    fields.brandKo.value = (menuData.brand && menuData.brand.nameKo) || '';
    fields.brandTagline.value = (menuData.brand && menuData.brand.tagline) || '';
    fields.lastUpdated.value = (menuData.meta && menuData.meta.lastUpdated) || '';
    fields.dailyNote.value = (menuData.brand && menuData.brand.dailyNote) || '';
    fields.crossNotice.value = (menuData.brand && menuData.brand.crossContaminationNotice) || '';
    fields.storeAddress.value = (menuData.storeInfo && menuData.storeInfo.address) || '';
    fields.storeHours.value = (menuData.storeInfo && menuData.storeInfo.hours) || '';
    fields.storeInstagram.value = (menuData.storeInfo && menuData.storeInfo.instagram) || '';
    fields.storePhone.value = (menuData.storeInfo && menuData.storeInfo.phone) || '';
  }

  function syncGlobalFieldsToData() {
    menuData.meta = menuData.meta || {};
    menuData.brand = menuData.brand || {};
    menuData.storeInfo = menuData.storeInfo || {};

    menuData.meta.isSampleMenu = fields.isSampleMenu.checked;
    menuData.meta.lastUpdated = fields.lastUpdated.value.trim() || new Date().toISOString().slice(0, 10);

    menuData.brand.nameEn = fields.brandEn.value.trim();
    menuData.brand.nameKo = fields.brandKo.value.trim();
    menuData.brand.tagline = fields.brandTagline.value.trim();
    menuData.brand.dailyNote = fields.dailyNote.value.trim();
    menuData.brand.crossContaminationNotice = fields.crossNotice.value.trim();
    menuData.brand.isSample = fields.isSampleMenu.checked;

    menuData.storeInfo.address = fields.storeAddress.value.trim();
    menuData.storeInfo.hours = fields.storeHours.value.trim();
    menuData.storeInfo.instagram = fields.storeInstagram.value.trim();
    menuData.storeInfo.phone = fields.storePhone.value.trim();
    menuData.storeInfo.isSample = fields.isSampleMenu.checked;
  }

  function renderFlavorEditors() {
    const flavors = menuData.flavors || [];
    countEl.textContent = String(flavors.length);
    listEl.innerHTML = '';

    flavors.forEach((flavor, index) => {
      const card = document.createElement('article');
      card.className = 'flavor-item';

      const allergensString = Array.isArray(flavor.allergens) ? flavor.allergens.join(', ') : '';
      const profile = flavor.tastingProfile || { sweetness: 3, richness: 3, freshness: 3 };

      card.innerHTML = `
        <div class="flavor-item__top">
          <div class="flavor-item__preview">
            <img class="flavor-item__thumb" src="${flavor.image || ''}" alt="${flavor.nameKo || ''}" />
            <div>
              <h3 class="flavor-item__heading">${flavor.number || String(index + 1).padStart(2, '0')}. ${flavor.nameKo || '새 플레이버'}</h3>
              <p class="flavor-item__sub">${flavor.nameEn || 'Flavor Name'}</p>
            </div>
          </div>
          <div class="flavor-item__toggles">
            <label class="toggle-inline">
              <input type="checkbox" data-key="isSignature" ${flavor.isSignature ? 'checked' : ''} />
              <span>시그니처</span>
            </label>
            <label class="toggle-inline">
              <input type="checkbox" data-key="isVegan" ${flavor.isVegan ? 'checked' : ''} />
              <span>비건</span>
            </label>
            <label class="toggle-inline">
              <input type="checkbox" data-key="isSoldOut" ${flavor.isSoldOut ? 'checked' : ''} />
              <span>품절</span>
            </label>
            <label class="toggle-inline">
              <input type="checkbox" data-key="isSample" ${flavor.isSample ? 'checked' : ''} />
              <span>샘플 표기</span>
            </label>
            <button type="button" class="btn btn--danger" data-remove>삭제</button>
          </div>
        </div>

        <div class="form-grid form-grid--3">
          <label class="field">
            <span class="field__label">번호</span>
            <input type="text" class="field__input" data-key="number" value="${escapeAttr(flavor.number || String(index + 1).padStart(2, '0'))}" />
          </label>
          <label class="field">
            <span class="field__label">한글명</span>
            <input type="text" class="field__input" data-key="nameKo" value="${escapeAttr(flavor.nameKo || '')}" />
          </label>
          <label class="field">
            <span class="field__label">영문명</span>
            <input type="text" class="field__input" data-key="nameEn" value="${escapeAttr(flavor.nameEn || '')}" />
          </label>
        </div>

        <div class="form-grid form-grid--3">
          <label class="field">
            <span class="field__label">카테고리</span>
            <select class="field__select" data-key="category">
              <option value="milk" ${flavor.category === 'milk' ? 'selected' : ''}>밀크 베이스 (milk)</option>
              <option value="sorbet" ${flavor.category === 'sorbet' ? 'selected' : ''}>비건 · 소르베 (sorbet)</option>
            </select>
          </label>
          <label class="field">
            <span class="field__label">이미지 경로 (1:1 정사각형 권장)</span>
            <input type="text" class="field__input" data-key="image" value="${escapeAttr(flavor.image || '')}" />
          </label>
          <label class="field">
            <span class="field__label">알레르기 성분 (쉼표 구분, 없으면 비워둠)</span>
            <input type="text" class="field__input" data-key="allergens" value="${escapeAttr(allergensString)}" placeholder="예: 우유, 견과류(피스타치오)" />
          </label>
        </div>

        <div class="form-grid form-grid--1">
          <label class="field">
            <span class="field__label">카드 요약 설명 (1~2줄)</span>
            <input type="text" class="field__input" data-key="shortNote" value="${escapeAttr(flavor.shortNote || '')}" />
          </label>
          <label class="field">
            <span class="field__label">팝업 상세 설명</span>
            <textarea class="field__textarea" rows="2" data-key="description">${escapeHtml(flavor.description || '')}</textarea>
          </label>
        </div>

        <div class="form-grid form-grid--2">
          <label class="field">
            <span class="field__label">원재료 · 산지 안내</span>
            <input type="text" class="field__input" data-key="originNote" value="${escapeAttr(flavor.originNote || '')}" />
          </label>
          <label class="field">
            <span class="field__label">알레르기 상세 문구</span>
            <input type="text" class="field__input" data-key="allergenDetail" value="${escapeAttr(flavor.allergenDetail || '')}" />
          </label>
        </div>

        <div class="form-grid form-grid--3">
          <label class="field">
            <span class="field__label">단맛 (1~5)</span>
            <input type="number" min="1" max="5" class="field__input" data-profile="sweetness" value="${Number(profile.sweetness) || 3}" />
          </label>
          <label class="field">
            <span class="field__label">진함 (1~5)</span>
            <input type="number" min="1" max="5" class="field__input" data-profile="richness" value="${Number(profile.richness) || 3}" />
          </label>
          <label class="field">
            <span class="field__label">산뜻함 (1~5)</span>
            <input type="number" min="1" max="5" class="field__input" data-profile="freshness" value="${Number(profile.freshness) || 3}" />
          </label>
        </div>
      `;

      // Bind live updates
      card.querySelectorAll('[data-key]').forEach((input) => {
        input.addEventListener('input', () => updateFlavorField(index, input, card));
        input.addEventListener('change', () => updateFlavorField(index, input, card));
      });

      card.querySelectorAll('[data-profile]').forEach((input) => {
        input.addEventListener('input', () => {
          const metric = input.dataset.profile;
          flavor.tastingProfile = flavor.tastingProfile || { sweetness: 3, richness: 3, freshness: 3 };
          flavor.tastingProfile[metric] = Math.max(1, Math.min(5, Number(input.value) || 3));
        });
      });

      card.querySelector('[data-remove]').addEventListener('click', () => {
        if (!window.confirm(`"${flavor.nameKo || '이 플레이버'}"를 목록에서 삭제하시겠습니까?`)) return;
        menuData.flavors.splice(index, 1);
        renderFlavorEditors();
      });

      listEl.appendChild(card);
    });
  }

  function updateFlavorField(index, input, card) {
    const flavor = menuData.flavors[index];
    if (!flavor) return;
    const key = input.dataset.key;

    if (input.type === 'checkbox') {
      flavor[key] = input.checked;
    } else if (key === 'allergens') {
      flavor.allergens = input.value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (key === 'category') {
      flavor.category = input.value;
      flavor.categoryLabel = input.value === 'sorbet' ? '비건 · 소르베' : '밀크 베이스';
    } else {
      flavor[key] = input.value;
    }

    // Refresh header preview
    const heading = card.querySelector('.flavor-item__heading');
    const sub = card.querySelector('.flavor-item__sub');
    const thumb = card.querySelector('.flavor-item__thumb');
    if (heading) heading.textContent = `${flavor.number || String(index + 1).padStart(2, '0')}. ${flavor.nameKo || '새 플레이버'}`;
    if (sub) sub.textContent = flavor.nameEn || 'Flavor Name';
    if (key === 'image' && thumb) thumb.src = flavor.image;
  }

  function escapeAttr(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function addFlavor() {
    const nextNum = String((menuData.flavors || []).length + 1).padStart(2, '0');
    menuData.flavors.push({
      id: `flavor-${Date.now()}`,
      number: nextNum,
      nameKo: '새 젤라또 플레이버',
      nameEn: 'New Seasonal Flavor',
      category: 'milk',
      categoryLabel: '밀크 베이스',
      isSignature: false,
      isVegan: false,
      isSoldOut: false,
      isSample: true,
      image: './images/flavors/01-fior-di-latte.jpg',
      shortNote: '간단한 특징을 입력해 주세요.',
      description: '상세 팝업에 표시될 플레이버 설명을 입력해 주세요.',
      originNote: '[샘플 원재료 안내] 원재료 정보를 입력해 주세요.',
      tastingProfile: { sweetness: 3, richness: 3, freshness: 3 },
      allergens: ['우유'],
      allergenDetail: '우유가 포함되어 있습니다.',
    });
    renderFlavorEditors();
    showToast(`새 플레이버(${nextNum})가 추가되었습니다. 내용을 입력한 뒤 저장해 주세요.`);
  }

  function downloadJson() {
    syncGlobalFieldsToData();
    const jsonText = JSON.stringify(menuData, null, 2);
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'flavors.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('flavors.json 파일이 다운로드되었습니다. 프로젝트의 data/flavors.json에 덮어쓰기 하시면 반영됩니다.');
  }

  async function saveToLocalServer() {
    syncGlobalFieldsToData();
    try {
      const res = await fetch('/api/save-menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(menuData, null, 2),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      showToast('data/flavors.json에 성공적으로 저장되었습니다! 고객용 메뉴 페이지에서 새로고침하면 즉시 반영됩니다.');
    } catch (err) {
      console.error(err);
      showToast(
        '로컬 저장 API(/api/save-menu)에 연결할 수 없습니다. serve.ps1 로컬 서버에서 실행 중인지 확인하시거나 [JSON 다운로드]를 이용해 주세요.',
        true
      );
    }
  }

  async function init() {
    document.getElementById('btn-add-flavor').addEventListener('click', addFlavor);
    document.getElementById('btn-download-json').addEventListener('click', downloadJson);
    document.getElementById('btn-save-server').addEventListener('click', saveToLocalServer);

    try {
      const res = await fetch(`${DATA_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      menuData = await res.json();
      bindGlobalFields();
      renderFlavorEditors();
    } catch (err) {
      console.error(err);
      showToast('data/flavors.json을 불러오지 못했습니다. 로컬 웹 서버를 통해 접속해 주세요.', true);
    }
  }

  init();
})();
