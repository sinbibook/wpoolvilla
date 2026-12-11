/**
 * Header & Footer Data Mapper
 * header.html, footer.html 전용 매핑 함수들을 포함한 클래스
 * BaseDataMapper를 상속받아 header/footer 공통 기능 제공
 */
class HeaderFooterMapper extends BaseDataMapper {
    constructor() {
        super();
        // 페이지 본문 매퍼가 아님 → __pageSelfMapped 플래그를 세우지 않음
        this.isPageMapper = false;
    }

    // ============================================================================
    // 🏠 HEADER MAPPINGS
    // ============================================================================

    /**
     * Favicon 매핑 (homepage.images.logo 데이터 사용)
     */
    mapFavicon() {
        if (!this.isDataLoaded) return;

        // 로고 URL 추출 (ImageHelpers가 있을 때만)
        const logoUrl = (typeof ImageHelpers !== 'undefined') ?
            ImageHelpers.extractLogoUrl(this.data) : null;

        if (logoUrl) {
            // 기존 favicon 링크 찾기
            let faviconLink = document.querySelector('link[rel="icon"]');

            // 없으면 새로 생성
            if (!faviconLink) {
                faviconLink = document.createElement('link');
                faviconLink.rel = 'icon';
                document.head.appendChild(faviconLink);
            }

            // favicon URL 설정
            faviconLink.href = logoUrl;
        }
    }

    /**
     * Header 로고 매핑 (텍스트 및 이미지)
     */
    mapHeaderLogo() {
        if (!this.isDataLoaded || !this.data.property) return;

        const property = this.data.property;

        // Header 로고 텍스트 매핑 (data-logo-text 속성 사용, customFields 우선)
        const logoTextElements = this.safeSelectAll('[data-logo-text]');
        logoTextElements.forEach(logoText => {
            if (logoText) {
                logoText.textContent = this.getPropertyName();
            }
        });

        // Header 로고 이미지 매핑 (data-logo 속성 사용)
        const logoImage = this.safeSelect('[data-logo]');
        if (logoImage) {
            // 로고 URL 추출
            const logoUrl = (typeof ImageHelpers !== 'undefined') ?
                ImageHelpers.extractLogoUrl(this.data) : null;

            if (logoUrl) {
                logoImage.onerror = () => {
                    console.warn('⚠️ 헤더 로고 이미지 로드 실패');
                    // 로드 실패 시 placeholder 적용
                    if (typeof ImageHelpers !== 'undefined') {
                        ImageHelpers.applyPlaceholder(logoImage);
                    }
                };
                logoImage.src = logoUrl;
                logoImage.alt = this.getPropertyName();
            } else {
                // 로고 URL 없을 때 placeholder 적용
                if (typeof ImageHelpers !== 'undefined') {
                    ImageHelpers.applyPlaceholder(logoImage);
                }
            }
        }
    }

    /**
     * Header 네비게이션 메뉴 동적 생성 (객실, 시설 메뉴 등)
     */
    mapHeaderNavigation() {
        if (!this.isDataLoaded) return;

        // 메인 메뉴 아이템 클릭 핸들러 설정
        this.mapMainMenuItems();

        // 객실 메뉴 동적 생성
        this.mapRoomMenuItems();

        // 시설 메뉴 동적 생성
        this.mapFacilityMenuItems();

        // 새 페이지 메뉴 enabled 체크
        this.mapNewPageMenuVisibility();

        // 예약 버튼에 realtimeBookingId 매핑
        this.mapReservationButtons();
    }

    /**
     * 예약 버튼에 realtimeBookingId 매핑 및 클릭 이벤트 설정
     */
    mapReservationButtons() {
        if (!this.isDataLoaded || !this.data.property) {
            return;
        }

        // realtimeBookingId 찾기 (전체 URL)
        const realtimeBookingId = this.data.property.realtimeBookingId;

        if (realtimeBookingId && realtimeBookingId.startsWith('http')) {
            const allBookingButtons = document.querySelectorAll('[data-booking-engine], [data-property-realtime-booking-id]');
            const openBookingUrl = () => window.open(realtimeBookingId, '_blank');

            allBookingButtons.forEach(button => {
                if (button.matches('[data-booking-engine]')) {
                    button.setAttribute('data-realtime-booking-id', realtimeBookingId);
                }
                button.onclick = openBookingUrl;
            });
        }

        // ybsId 찾기
        const ybsId = this.data.property.ybsId;
        const ybsButtons = document.querySelectorAll('[data-ybs-booking]');

        if (ybsId && ybsId.trim() !== '') {
            // YBS 예약 URL 생성
            const ybsUrl = `https://rev.yapen.co.kr/external?ypIdx=${ybsId}`;

            // 모든 YBS 버튼에 클릭 이벤트 설정 및 표시
            ybsButtons.forEach(button => {
                button.setAttribute('data-ybs-id', ybsId);
                // 데스크톱/모바일 모두 flex로 표시
                button.style.display = 'flex';
                button.onclick = () => {
                    window.open(ybsUrl, '_blank');
                };
            });
        } else {
            // ybsId가 없거나 빈 문자열이면 YBS 버튼 숨김 (CSS 기본값 유지)
            ybsButtons.forEach(button => {
                button.style.display = 'none';
            });
        }
    }

    /**
     * 메인 메뉴 아이템 클릭 핸들러 설정
     */
    mapMainMenuItems() {
        // Spaces 메뉴 - 첫 번째 객실로 이동
        const spacesMenu = document.querySelector('[data-room-link]');
        if (spacesMenu) {
            const rooms = this.safeGet(this.data, 'rooms');
            if (rooms && rooms.length > 0) {
                spacesMenu.onclick = () => {
                    window.location.href = this.buildUrl('room.html', { id: rooms[0].id });
                };
            }
        }

        // Specials 메뉴 - 첫 번째 시설로 이동
        const specialsMenu = document.querySelector('[data-facility-link]');
        if (specialsMenu) {
            const facilities = this.safeGet(this.data, 'property.facilities');
            if (facilities && facilities.length > 0) {
                specialsMenu.onclick = () => {
                    window.location.href = this.buildUrl('facility.html', { id: facilities[0].id });
                };
            }
        }
    }

    /**
     * 헬퍼 메서드: 메뉴 아이템들을 동적으로 생성
     * @param {Array} items - 메뉴 아이템 데이터 배열
     * @param {string} classPrefix - CSS 클래스 접두사 (sub-spaces-, sub-specials- 등)
     * @param {string} mobileContainerId - 모바일 메뉴 컨테이너 ID
     * @param {string} urlTemplate - URL 템플릿 (room.html, facility.html 등)
     * @param {string} defaultNamePrefix - 기본 이름 접두사 (객실, 시설 등)
     * @param {number} maxItems - 최대 표시할 아이템 수 (기본: 무제한)
     * @param {Function} customClickHandler - 커스텀 클릭 핸들러 (선택사항)
     */
    _createMenuItems(items, classPrefix, mobileContainerId, urlTemplate, defaultNamePrefix, maxItems = null, customClickHandler = null) {
        if (!items || !Array.isArray(items)) return;

        // Desktop 서브메뉴 업데이트
        const desktopMenu = document.querySelector('.sub-menus');
        if (desktopMenu) {
            // 기존 메뉴 아이템들 제거
            const existingItems = desktopMenu.querySelectorAll(`[class*="${classPrefix}"]`);
            existingItems.forEach(item => item.remove());

            // 메뉴 카테고리별 left 위치 정의
            const leftPositions = {
                'sub-about-': 15,
                'sub-spaces-': 121,
                'sub-specials-': 228,
                'sub-reservation-': 332
            };

            // 현재 카테고리의 left 위치 가져오기
            const leftPosition = leftPositions[classPrefix] || 0;

            // 새로운 메뉴 아이템들 생성
            const displayItems = maxItems ? items.slice(0, maxItems) : items;
            displayItems.forEach((item, index) => {
                const menuItem = document.createElement('div');
                menuItem.className = `sub-menu-item ${classPrefix}${index + 1}`;
                menuItem.textContent = item.name || `${defaultNamePrefix}${index + 1}`;

                // 동적으로 위치 계산 (첫 번째: 29px, 그 다음부터 34px씩 증가)
                const topPosition = 29 + (index * 34);
                menuItem.style.cssText = `left: ${leftPosition}px; top: ${topPosition}px;`;

                // 클릭 이벤트 추가
                menuItem.addEventListener('click', () => {
                    if (customClickHandler) {
                        customClickHandler(item.id);
                    } else {
                        window.location.href = `${urlTemplate}?id=${item.id}`;
                    }
                });

                desktopMenu.appendChild(menuItem);
            });

            // 서브메뉴 컨테이너 높이 동적 조정
            // 가장 많은 메뉴를 가진 카테고리 기준으로 높이 계산
            const allSubMenuItems = desktopMenu.querySelectorAll('.sub-menu-item');
            if (allSubMenuItems.length > 0) {
                // 각 메뉴 아이템 중 가장 아래에 있는 항목의 bottom 위치 계산
                let maxBottom = 0;
                allSubMenuItems.forEach(item => {
                    // inline style과 CSS로 정의된 top 값 모두 읽기
                    const computedTop = window.getComputedStyle(item).top;
                    const top = parseInt(computedTop) || parseInt(item.style.top) || 0;
                    const itemHeight = 34; // 각 메뉴 아이템 높이 (padding 포함)
                    const bottom = top + itemHeight;
                    if (bottom > maxBottom) {
                        maxBottom = bottom;
                    }
                });

                // 여유 공간 추가 (상단 9px + 하단 여유)
                const containerHeight = maxBottom + 10;
                desktopMenu.style.height = `${containerHeight}px`;
            }
        }

        // Mobile 서브메뉴 업데이트
        const mobileContainer = document.getElementById(mobileContainerId);
        if (mobileContainer) {
            mobileContainer.innerHTML = '';

            items.forEach((item, index) => {
                const menuButton = document.createElement('button');
                menuButton.className = 'mobile-sub-item';
                menuButton.textContent = item.name || `${defaultNamePrefix}${index + 1}`;

                // 클릭 이벤트 추가
                menuButton.addEventListener('click', () => {
                    if (customClickHandler) {
                        customClickHandler(item.id);
                    } else {
                        window.location.href = `${urlTemplate}?id=${item.id}`;
                    }
                });

                mobileContainer.appendChild(menuButton);
            });
        }
    }

    /**
     * 객실 메뉴 아이템 동적 생성 (Side Header용, customFields 우선)
     */
    mapRoomMenuItems() {
        const roomData = this.safeGet(this.data, 'rooms');
        if (!roomData || !Array.isArray(roomData)) return;

        // displayOrder로 정렬
        const sortedRooms = [...roomData].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

        // 객실 리스트 컨테이너 찾기
        const roomsList = this.safeSelect('[data-rooms-list]');
        if (!roomsList) return;

        // 기존 내용 초기화
        roomsList.innerHTML = '';

        // 각 객실 아이템 생성 (customFields 우선)
        sortedRooms.forEach((room) => {
            const li = document.createElement('li');
            const a = document.createElement('a');

            a.textContent = this.getRoomName(room);
            a.style.cursor = 'pointer';

            // 클릭 이벤트 추가
            a.addEventListener('click', () => {
                window.location.href = this.buildUrl('room.html', { id: room.id });
            });

            li.appendChild(a);
            roomsList.appendChild(li);
        });
    }

    /**
     * 시설 메뉴 아이템 동적 생성 (Side Header용)
     */
    mapFacilityMenuItems() {
        const facilityData = this.safeGet(this.data, 'property.facilities');
        if (!facilityData || !Array.isArray(facilityData)) return;

        // displayOrder로 정렬
        const sortedFacilities = [...facilityData].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

        // 편의시설 리스트 컨테이너 찾기
        const facilitiesList = this.safeSelect('[data-facilities-list]');
        if (!facilitiesList) return;

        // 기존 내용 초기화
        facilitiesList.innerHTML = '';

        // 각 편의시설 아이템 생성
        sortedFacilities.forEach((facility) => {
            const li = document.createElement('li');
            const a = document.createElement('a');

            a.textContent = this.sanitizeText(facility.name, '편의시설');
            a.style.cursor = 'pointer';

            // 클릭 이벤트 추가
            a.addEventListener('click', () => {
                window.location.href = this.buildUrl('facility.html', { id: facility.id });
            });

            li.appendChild(a);
            facilitiesList.appendChild(li);
        });
    }

    /**
     * 메뉴 배너 이미지 매핑 (customFields 우선)
     * customFields.property.images (property_exterior) 사용
     */
    mapMenuBannerImg() {
        if (!this.isDataLoaded) return;

        const bannerImg = this.safeSelect('[data-menu-banner-img]');
        if (!bannerImg) return;

        // customFields에서 property_exterior 카테고리 이미지 가져오기
        const exteriorImages = this.getPropertyImages('property_exterior');

        if (exteriorImages.length > 0) {
            bannerImg.src = exteriorImages[0].url;
            bannerImg.alt = this.sanitizeText(exteriorImages[0].description, '메뉴 배너 이미지');
        } else {
            // placeholder 적용
            if (typeof ImageHelpers !== 'undefined') {
                ImageHelpers.applyPlaceholder(bannerImg);
            }
        }
    }

    // ============================================================================
    // 🦶 FOOTER MAPPINGS
    // ============================================================================

    /**
     * Footer 로고 매핑
     */
    mapFooterLogo() {
        if (!this.isDataLoaded || !this.data.property) return;

        const property = this.data.property;

        // Footer 로고 이미지 매핑 (data-footer-logo 속성 사용)
        const footerLogoImage = this.safeSelect('[data-footer-logo]');
        if (footerLogoImage) {
            // 로고 URL 추출
            const logoUrl = (typeof ImageHelpers !== 'undefined') ?
                ImageHelpers.extractLogoUrl(this.data) : null;

            if (logoUrl) {
                footerLogoImage.onerror = () => {
                    console.warn('⚠️ 푸터 로고 이미지 로드 실패');
                    // 로드 실패 시 placeholder 적용
                    if (typeof ImageHelpers !== 'undefined') {
                        ImageHelpers.applyPlaceholder(footerLogoImage);
                    }
                };
                footerLogoImage.src = logoUrl;
                footerLogoImage.alt = this.getPropertyName();
            } else {
                // 로고 URL 없을 때 placeholder 적용
                if (typeof ImageHelpers !== 'undefined') {
                    ImageHelpers.applyPlaceholder(footerLogoImage);
                }
            }
        }
    }

    /**
     * Footer 농어촌민박사업자 이미지 매핑
     * MAPPER: homepage.customFields.footer.ruralStayMarks (최대 세 장, 단일 ruralStayMark 호환) → [data-footer-rural-stay-mark] (로고 아래, 전화번호 위)
     * 이미지가 있을 때만 노출하고, 없으면 숨겨 기존 푸터와 같다.
     * 프리뷰는 같은 페이지에서 다시 매핑하므로 매번 표시 상태를 되돌린다.
     */
    mapFooterRuralStayMark() {
        const footer = this.safeGet(this.data, 'homepage.customFields.footer') || {};
        const marks = Array.isArray(footer.ruralStayMarks)
            ? footer.ruralStayMarks.slice(0, 3)
            : [footer.ruralStayMark];
        const count = marks.filter(mark => mark && mark.url).length;

        document.querySelectorAll('[data-footer-rural-stay-mark-wrap]').forEach(wrap => {
            wrap.style.display = count ? '' : 'none';
            wrap.querySelectorAll('[data-footer-rural-stay-mark]').forEach((img, index) => {
                const mark = marks[index];
                const url = mark && mark.url ? String(mark.url) : '';
                img.style.display = url ? 'inline-block' : 'none';
                img.style.maxWidth = count > 1 ? 'calc((100% - ' + 12 * (count - 1) + 'px) / ' + count + ')' : '';
                img.style.marginLeft = url && marks.slice(0, index).some(function (prev) { return prev && prev.url; }) ? '12px' : '';
                if (!url) {
                    img.removeAttribute('src');
                    return;
                }
                img.src = url;
                img.alt = (mark.description && String(mark.description).trim()) || '농어촌민박사업자';
            });
        });
    }

    /**
     * Footer 사업자 정보 매핑
     */
    mapFooterInfo() {
        if (!this.isDataLoaded || !this.data.property) return;

        const property = this.data.property;
        const businessInfo = property.businessInfo;

        if (!businessInfo) {
            return;
        }

        // 전화번호 매핑 - 디자인상 레이블 없이 전화번호만 표시 (푸터 왼쪽 영역에 숙소명과 연락처를 크게 강조하기 위함)
        const footerPhone = this.safeSelect('[data-footer-phone]');
        if (footerPhone && property.contactPhone) {
            footerPhone.textContent = `${property.contactPhone}`;
        }

        // 이메일 매핑
        const emailElement = this.safeSelect('[data-footer-email]');
        if (emailElement && property.contactEmail) {
            emailElement.textContent = property.contactEmail;
        }

        // 주소 매핑 (property.address 사용)
        const addressElement = this.safeSelect('[data-footer-address]');
        if (addressElement && property.address) {
            addressElement.textContent = property.address;
        }

        // 대표자명 매핑
        const representativeElement = this.safeSelect('[data-footer-representative]');
        if (representativeElement && businessInfo.representativeName) {
            representativeElement.textContent = `대표자 : ${businessInfo.representativeName}`;
        }

        // 사업자번호 매핑
        const businessNumberElement = this.safeSelect('[data-footer-business-number]');
        if (businessNumberElement && businessInfo.businessNumber) {
            businessNumberElement.textContent = `사업자번호 : ${businessInfo.businessNumber}`;
        }

        // 통신판매업신고번호
        const ecommerceElement = this.safeSelect('[data-footer-ecommerce]');
        if (ecommerceElement) {
            if (businessInfo.eCommerceRegistrationNumber) {
                ecommerceElement.textContent = `통신판매업신고번호 : ${businessInfo.eCommerceRegistrationNumber}`;
            } else {
                // 통신판매업신고번호가 없으면 부모 라인 전체 숨김
                const parentLine = ecommerceElement.closest('.footer-info-line');
                if (parentLine) {
                    parentLine.style.display = 'none';
                }
            }
        }

        // 저작권 정보 매핑
        const copyrightElement = this.safeSelect('[data-footer-copyright]');
        if (copyrightElement) {
            const currentYear = new Date().getFullYear();
            // property.tripProviderName(Trip11 공급자명) 이 있으면 그 이름으로, 없으면 기존 '신비서'
            // innerHTML 에 들어가므로 태그로 해석될 문자는 제거한다
            const provider = String(this.safeGet(this.data, 'property.tripProviderName') || '').trim().replace(/[&<>"]/g, '') || '신비서';
            copyrightElement.innerHTML = `<a href="https://sinbibook.com" target="_blank" style="color: inherit; text-decoration: none;">© ${currentYear} ${provider}. All rights reserved.</a>`;
        }
    }

    /**
     * Footer 메뉴 매핑 (객실, 시설) - customFields 우선
     */
    mapFooterMenus() {
        if (!this.isDataLoaded) return;

        // 객실 메뉴 매핑 (customFields 우선)
        const roomsContainer = this.safeSelect('[data-footer-rooms]');
        if (roomsContainer) {
            const rooms = this.data.rooms || [];
            roomsContainer.innerHTML = '';

            if (rooms.length === 0) {
                const emptyLink = document.createElement('a');
                emptyLink.textContent = '객실명';
                emptyLink.href = '#';
                emptyLink.onclick = () => navigateTo('room');
                roomsContainer.appendChild(emptyLink);
            } else {
                // displayOrder로 정렬
                const sortedRooms = [...rooms].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
                sortedRooms.forEach((room) => {
                    const link = document.createElement('a');
                    link.textContent = this.getRoomName(room);
                    link.href = '#';
                    link.onclick = () => navigateTo('room', room.id);
                    roomsContainer.appendChild(link);
                });
            }
        }

        // 시설 메뉴 매핑 - property.facilities 경로 사용
        const facilitiesContainer = this.safeSelect('[data-footer-facilities]');
        if (facilitiesContainer) {
            const facilities = this.safeGet(this.data, 'property.facilities') || [];
            facilitiesContainer.innerHTML = '';

            if (facilities.length === 0) {
                const emptyLink = document.createElement('a');
                emptyLink.textContent = '시설명';
                emptyLink.href = '#';
                emptyLink.onclick = () => navigateTo('facility');
                facilitiesContainer.appendChild(emptyLink);
            } else {
                // displayOrder로 정렬
                const sortedFacilities = [...facilities].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
                sortedFacilities.forEach((facility, index) => {
                    const link = document.createElement('a');
                    link.textContent = this.sanitizeText(facility.name, `시설 ${index + 1}`);
                    link.href = '#';
                    link.onclick = () => navigateTo('facility', facility.id);
                    facilitiesContainer.appendChild(link);
                });
            }
        }
    }

    // ============================================================================
    // 🔄 TEMPLATE METHODS IMPLEMENTATION
    // ============================================================================

    /**
     * Header 전체 매핑 실행
     */
    async mapHeader() {
        if (!this.isDataLoaded) {
            console.error('Cannot map header: data not loaded');
            return;
        }

        // Favicon 매핑
        this.mapFavicon();

        // Header 매핑
        this.mapHeaderLogo();
        this.mapHeaderNavigation();

        // 메뉴 배너 이미지 매핑
        this.mapMenuBannerImg();
    }

    /**
     * Footer 소셜 링크 매핑
     */
    mapFooterSocialLinks() {
        if (!this.isDataLoaded) return;

        const socialLinks = this.safeGet(this.data, 'homepage.socialLinks');

        // socialLinks가 빈 객체인지 체크
        const hasAnyLink = socialLinks && Object.keys(socialLinks).length > 0;

        // Facebook
        const fbLink = this.safeSelect('[data-social-facebook]');
        if (fbLink) {
            if (hasAnyLink && socialLinks.facebook && socialLinks.facebook.trim() !== '') {
                fbLink.href = socialLinks.facebook;
                fbLink.target = '_blank';
                fbLink.rel = 'noopener noreferrer';
                fbLink.classList.remove('is-hidden');
            } else {
                fbLink.classList.add('is-hidden');
            }
        }

        // Instagram
        const igLink = this.safeSelect('[data-social-instagram]');
        if (igLink) {
            if (hasAnyLink && socialLinks.instagram && socialLinks.instagram.trim() !== '') {
                igLink.href = socialLinks.instagram;
                igLink.target = '_blank';
                igLink.rel = 'noopener noreferrer';
                igLink.classList.remove('is-hidden');
            } else {
                igLink.classList.add('is-hidden');
            }
        }

        // Blog
        const blogLink = this.safeSelect('[data-social-blog]');
        if (blogLink) {
            if (hasAnyLink && socialLinks.blog && socialLinks.blog.trim() !== '') {
                blogLink.href = socialLinks.blog;
                blogLink.target = '_blank';
                blogLink.rel = 'noopener noreferrer';
                blogLink.classList.remove('is-hidden');
            } else {
                blogLink.classList.add('is-hidden');
            }
        }
    }

    /** 푸터 실시간 달력: HTTP(S) 링크만 새 탭으로 연결하고 없으면 숨긴다. */
    mapFooterCalendar() {
        const raw = this.safeGet(this.data, 'homepage.customFields.footer.calendarUrl');
        const value = typeof raw === 'string' ? raw.trim() : '';
        let valid = false;
        if (/^https?:\/\//i.test(value)) {
            try {
                const parsed = new URL(value);
                valid = (parsed.protocol === 'http:' || parsed.protocol === 'https:') && !!parsed.hostname;
            } catch (error) {
                valid = false;
            }
        }
        document.querySelectorAll('[data-footer-calendar-link]').forEach(link => {
            link.style.display = valid ? '' : 'none';
            if (valid) link.setAttribute('href', value);
            else link.removeAttribute('href');
        });
    }

    /**
     * Footer 전체 매핑 실행
     */
    async mapFooter() {
        if (!this.isDataLoaded) {
            console.error('Cannot map footer: data not loaded');
            return;
        }

        this.mapFooterCalendar();

        // Footer 매핑
        this.mapFooterLogo();
        this.mapFooterRuralStayMark();
        this.mapFooterInfo();
        this.mapFooterMenus();
        this.mapFooterSocialLinks();

        // E-commerce registration 매핑
        this.mapEcommerceRegistration();
    }

    /**
     * Header & Footer 전체 매핑 실행
     */
    async mapHeaderFooter() {
        if (!this.isDataLoaded) {
            console.error('Cannot map header/footer: data not loaded');
            return;
        }

        // 우측 하단 예약하기 · 상담하기 (js/trip-float-buttons.js, 전 template-* 공통)
        if (window.TripFloatButtons) {
            window.TripFloatButtons.render(this.data.property || {});
        }

        // 동시에 실행
        await Promise.all([
            this.mapHeader(),
            this.mapFooter()
        ]);
    }

    /**
     * 새로운 페이지 메뉴 활성화/비활성화 제어
     * nearby-attractions, layout-map의 enabled 값에 따라 메뉴 표시/숨김
     */
    mapNewPageMenuVisibility() {
        if (!this.isDataLoaded) return;

        const pages = this.safeGet(this.data, 'homepage.customFields.pages');
        if (!pages) return;

        // Nearby Attractions 메뉴 제어
        const naEnabled = pages?.nearbyAttractions?.sections?.[0]?.enabled !== false;
        const naMenu = document.querySelector('[data-nearby-attractions-menu]');
        if (naMenu) {
            naMenu.style.display = naEnabled ? '' : 'none';
        }

        // Layout Map 메뉴 제어
        const lmEnabled = pages?.layoutMap?.sections?.[0]?.enabled !== false;
        const lmMenu = document.querySelector('[data-layout-map-menu]');
        if (lmMenu) {
            lmMenu.style.display = lmEnabled ? '' : 'none';
        }
    }

    /**
     * BaseMapper에서 요구하는 mapPage 메서드 구현
     */
    async mapPage() {
        return this.mapHeaderFooter();
    }
}

// ES6 모듈 및 글로벌 노출
if (typeof module !== 'undefined' && module.exports) {
    module.exports = HeaderFooterMapper;
} else {
    window.HeaderFooterMapper = HeaderFooterMapper;
}