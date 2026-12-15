/**
 * Landing Page Data Mapper
 * landing.html 전용 매핑 함수들을 포함한 클래스
 * 여러 숙소 중 하나를 고르는 게이트 페이지 (헤더/푸터 없음)
 * 데이터: homepage.customFields.pages.landing.sections[0] = { enabled, hero: { images }, about: [카드] }
 */
class LandingMapper extends BaseDataMapper {
    constructor() {
        super();
    }

    // ============================================================================
    // 🏠 LANDING PAGE MAPPINGS
    // ============================================================================

    /**
     * 선택된 첫 이미지 URL (isSelected + sortOrder 기준)
     */
    _getSelectedImageUrl(images) {
        const selected = (Array.isArray(images) ? images : [])
            .filter(image => image?.isSelected)
            .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
        return selected[0]?.url || '';
    }

    /**
     * 카드를 노출 순서(order)대로 정렬. order 가 없으면 맨 뒤, 같으면 배열 순서 유지
     */
    _getSortedCards(section) {
        const getOrder = card => Number.isFinite(card.order) ? card.order : Number.MAX_SAFE_INTEGER;
        return (Array.isArray(section.about) ? section.about : [])
            .filter(Boolean)
            .sort((a, b) => getOrder(a) - getOrder(b));
    }

    /**
     * 카드 이동 주소. 이 숙소 카드는 index.html, 연결 숙소는 저장된 도메인.
     * 어드민 미리보기(iframe) 안에서는 이 숙소 카드도 이 숙소의 실제 도메인으로 보낸다.
     * 도메인이 없는 카드는 이동할 곳이 없으므로 null.
     * 도착한 홈이 랜딩으로 되돌아오지 않는 것은 landing-gate.js 가 referrer 로 판단한다.
     */
    _getCardHref(card) {
        const propertyId = this.safeGet(this.data, 'property.id');
        if (propertyId && card.propertyId === propertyId) {
            // 어드민 미리보기(iframe)에서는 상대 경로가 템플릿 견본 사이트(sinbibook.github.io/템플릿)로 열려
            // 숙소 데이터 없는 화면이 뜬다. 미리보기에서는 이 숙소의 실제 도메인으로 보낸다.
            if (window.top !== window.self) return this._getDomainHref(this.safeGet(this.data, 'property.domain'));
            return './index.html';
        }
        return this._getDomainHref(card.domain);
    }

    /**
     * 숙소 도메인 → 사이트 주소. 도메인이 없으면 이동할 곳이 없으므로 null.
     */
    _getDomainHref(rawDomain) {
        const domain = this.sanitizeText(rawDomain).replace(/\/+$/, '');
        if (!domain) return null;
        return `${/^https?:\/\//i.test(domain) ? domain : `https://${domain}`}/`;
    }

    _createElement(tagName, className, text) {
        const element = document.createElement(tagName);
        element.className = className;
        if (text) element.textContent = text;
        return element;
    }

    /**
     * 카드 1장 생성
     * 배경 = 카드의 images, 로고 = hero.images 중 blockId 가 같은 것 (없으면 숙소명)
     * 소개 문구(title)는 입력했을 때만 표시
     */
    _createCard(card, logoImages) {
        const propertyName = this.sanitizeText(card.propertyName);
        const title = this.sanitizeText(card.title);

        const link = document.createElement('a');
        const href = this._getCardHref(card);
        link.href = href || '#';
        if (href) link.target = '_blank';

        const background = this._createElement('div', 'landing_card_bg');
        const backgroundUrl = this._getSelectedImageUrl(card.images) || ImageHelpers.EMPTY_IMAGE_SVG;
        background.style.background = `url('${backgroundUrl.replace(/'/g, '%27')}') center / cover no-repeat`;

        const content = this._createElement('div', 'landing_card_content');
        const logoUrl = this._getSelectedImageUrl(logoImages.filter(image => image?.blockId === card.blockId));
        if (logoUrl) {
            const logo = this._createElement('img', 'landing_card_logo_img');
            logo.src = logoUrl;
            logo.alt = propertyName || title;
            content.appendChild(logo);
        } else if (propertyName) {
            content.appendChild(this._createElement('p', 'landing_card_name', propertyName));
        }
        if (title) {
            content.appendChild(this._createElement('p', 'landing_card_title', title));
        }

        link.append(background, this._createElement('div', 'landing_card_overlay'), content);

        const item = this._createElement('li', 'landing_card');
        item.appendChild(link);
        return item;
    }

    /**
     * 숙소 카드 매핑. 카드 수(data-count)가 칸 수를 정한다
     */
    mapCards(section) {
        const list = this.safeSelect('[data-landing-cards]');
        if (!list) return;

        const cards = this._getSortedCards(section);
        const logoImages = Array.isArray(section.hero?.images) ? section.hero.images : [];

        list.dataset.count = String(Math.min(cards.length, 3) || 1);
        list.replaceChildren(...cards.map(card => this._createCard(card, logoImages)));
    }

    /**
     * Favicon 매핑 (헤더/푸터 매퍼를 쓰지 않는 페이지라 여기서 처리)
     */
    mapFavicon() {
        const logoUrl = ImageHelpers.extractLogoUrl(this.data);
        if (!logoUrl) return;

        let link = this.safeSelect('link[rel="icon"]');
        if (!link) {
            link = document.createElement('link');
            link.rel = 'icon';
            document.head.appendChild(link);
        }
        link.href = logoUrl;
    }

    // ============================================================================
    // 🔄 TEMPLATE METHODS IMPLEMENTATION
    // ============================================================================

    /**
     * Landing 페이지 전체 매핑 실행
     */
    async mapPage() {
        if (!this.isDataLoaded) return;

        const section = this.safeGet(this.data, 'homepage.customFields.pages.landing.sections.0');

        // 랜딩을 켠 경우에만 보여준다 (landing-gate.js 와 같은 기준)
        if (section?.enabled !== true) {
            window.location.replace('404.html');
            return;
        }

        this.mapCards(section);
        this.mapFavicon();
        this.updateMetaTags();
    }
}

// ES6 모듈 및 글로벌 노출
if (typeof module !== 'undefined' && module.exports) {
    module.exports = LandingMapper;
} else {
    window.LandingMapper = LandingMapper;
}

// 자동 초기화
// 첫 화면이라 PreviewHandler 의 2초 대기를 기다리지 않고 바로 매핑한다.
// 어드민 미리보기(iframe)에서는 PreviewHandler 가 데이터를 받아 처리한다.
(function() {
    'use strict';

    function initMapper() {
        if (window.top !== window.self) return;

        // 2초 뒤 같은 카드를 다시 그려 호버 상태가 끊기지 않게 PreviewHandler 의 fallback 을 멈춘다
        if (window.previewHandler) clearTimeout(window.previewHandler.fallbackTimeout);

        const mapper = new LandingMapper();
        window.baseMapper = mapper;
        mapper.initialize();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMapper);
    } else {
        initMapper();
    }
})();
