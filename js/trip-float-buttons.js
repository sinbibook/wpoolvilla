/**
 * 우측 하단 플로팅 버튼 — 예약하기(위, 모바일만) + 상담하기(아래)
 *
 * 트립 템플릿(t-template-*)의 footer 플로팅 버튼과 같은 이미지 · 같은 자리 · 같은 노출 기준이다.
 *   PC(641px 이상)  상담하기만
 *   모바일(640px 이하) 예약하기 + 상담하기 (상담하기가 없으면 예약하기가 맨 아래로 내려간다)
 * 기준 사이트: sigolswim.kr (2026-12-08 요청)
 * 모든 template-* 에 같은 파일을 둔다 — 고칠 때는 전 템플릿을 같이 고친다.
 * 이 버튼이 들어오면서 템플릿마다 있던 우측 하단 예약 · YBS 플로팅 버튼은 지웠다(2026-12-08).
 *
 *   예약하기  property.realtimeBookingId   640px 이하만 (값이 없거나 링크가 아니면 숨김)
 *   상담하기  property.tripPropertyId      파트너 타입이 총판A(distributor_a)일 때만, 전 화면폭
 *            → https://www.bookingplay.co.kr/api/cti_eicn/kakao_happy_talk?tid={tripPropertyId}
 *
 * 파트너 타입 원천은 백오피스 DB public.contract_info.partner_type 이고 BFF 가 코드 문자열을
 * property.partnerType 으로 그대로 내려준다 (distributor_a 총판A · distributor_b 총판B · sales_agency 판매대행).
 *
 * 헤더의 실시간예약 버튼과는 별개다. 마크업 · CSS · 이미지가 모두 이 파일 안에 있어
 * 페이지에는 <script> 한 줄만 넣고, header-footer-mapper 가 데이터를 받은 뒤
 * TripFloatButtons.render(property) 를 부른다. 여러 번 불러도 버튼은 하나만 남는다.
 */
(function (global) {
  'use strict';

  var CONSULT_BASE_URL = 'https://www.bookingplay.co.kr/api/cti_eicn/kakao_happy_talk?tid=';
  var CONSULT_PARTNER_TYPES = ['distributor_a'];
  var BOOKINGPLAY_BASE_URL = 'https://www.bookingplay.co.kr/booking/1/';

  // 트립 템플릿 images/talk.png (예약하기) · images/consult.png (상담하기), 92x91
  var RESERVE_IMG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFwAAABbCAYAAAD+6uLgAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAA3ZpVFh0WE1MOmNvbS5hZG9iZS54bXAAAAAAADw/eHBhY2tldCBiZWdpbj0i77u/IiBpZD0iVzVNME1wQ2VoaUh6cmVTek5UY3prYzlkIj8+IDx4OnhtcG1ldGEgeG1sbnM6eD0iYWRvYmU6bnM6bWV0YS8iIHg6eG1wdGs9IkFkb2JlIFhNUCBDb3JlIDkuMS1jMDAyIDc5LmExY2QxMmY0MSwgMjAyNC8xMS8wOC0xNjowOToyMCAgICAgICAgIj4gPHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj4gPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9IiIgeG1sbnM6eG1wTU09Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9tbS8iIHhtbG5zOnN0UmVmPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvc1R5cGUvUmVzb3VyY2VSZWYjIiB4bWxuczp4bXA9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC8iIHhtcE1NOk9yaWdpbmFsRG9jdW1lbnRJRD0ieG1wLmRpZDo3MjU1OWE3ZC1kMDI5LTI4NGUtYjdlMC1mMDZjOGU5YTg4MzIiIHhtcE1NOkRvY3VtZW50SUQ9InhtcC5kaWQ6REI5RjY1RDY4Qzk0MTFGMDk2NTdDRDNDMkY3MDZBMTkiIHhtcE1NOkluc3RhbmNlSUQ9InhtcC5paWQ6REI5RjY1RDU4Qzk0MTFGMDk2NTdDRDNDMkY3MDZBMTkiIHhtcDpDcmVhdG9yVG9vbD0iQWRvYmUgUGhvdG9zaG9wIDI2LjMgKFdpbmRvd3MpIj4gPHhtcE1NOkRlcml2ZWRGcm9tIHN0UmVmOmluc3RhbmNlSUQ9InhtcC5paWQ6NzI1NTlhN2QtZDAyOS0yODRlLWI3ZTAtZjA2YzhlOWE4ODMyIiBzdFJlZjpkb2N1bWVudElEPSJ4bXAuZGlkOjcyNTU5YTdkLWQwMjktMjg0ZS1iN2UwLWYwNmM4ZTlhODgzMiIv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';
  var CONSULT_IMG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFwAAABbCAYAAAD+6uLgAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAA3ZpVFh0WE1MOmNvbS5hZG9iZS54bXAAAAAAADw/eHBhY2tldCBiZWdpbj0i77u/IiBpZD0iVzVNME1wQ2VoaUh6cmVTek5UY3prYzlkIj8+IDx4OnhtcG1ldGEgeG1sbnM6eD0iYWRvYmU6bnM6bWV0YS8iIHg6eG1wdGs9IkFkb2JlIFhNUCBDb3JlIDkuMS1jMDAyIDc5LmExY2QxMmY0MSwgMjAyNC8xMS8wOC0xNjowOToyMCAgICAgICAgIj4gPHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj4gPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9IiIgeG1sbnM6eG1wTU09Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9tbS8iIHhtbG5zOnN0UmVmPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvc1R5cGUvUmVzb3VyY2VSZWYjIiB4bWxuczp4bXA9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC8iIHhtcE1NOk9yaWdpbmFsRG9jdW1lbnRJRD0ieG1wLmRpZDo3MjU1OWE3ZC1kMDI5LTI4NGUtYjdlMC1mMDZjOGU5YTg4MzIiIHhtcE1NOkRvY3VtZW50SUQ9InhtcC5kaWQ6RTMzQkFCMDM4Qzk0MTFGMEIzMzVFNTVDQzNGQzI5REYiIHhtcE1NOkluc3RhbmNlSUQ9InhtcC5paWQ6RTMzQkFCMDI4Qzk0MTFGMEIzMzVFNTVDQzNGQzI5REYiIHhtcDpDcmVhdG9yVG9vbD0iQWRvYmUgUGhvdG9zaG9wIDI2LjMgKFdpbmRvd3MpIj4gPHhtcE1NOkRlcml2ZWRGcm9tIHN0UmVmOmluc3RhbmNlSUQ9InhtcC5paWQ6MWUyMzk5ZjAtNDE2Ni0xYjQ1LThkYmUtMmIyMmNhNDk5NjAzIiBzdFJlZjpkb2N1bWVudElEPSJ4bXAuZGlkOjcyNTU5YTdkLWQwMjktMjg0ZS1iN2UwLWYwNmM4ZTlhODgzMiIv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';

  // 트립 템플릿 .for_m 과 같은 경계다.
  var MOBILE_QUERY = '(max-width: 640px)';

  var ROOT_ID = 'trip-float-buttons';
  var STYLE_ID = 'trip-float-buttons-style';

  var CSS = [
    '#' + ROOT_ID + '{position:fixed;right:7px;bottom:6px;z-index:999;display:flex;flex-direction:column;align-items:flex-end;margin:0;padding:0;}',
    '#' + ROOT_ID + ' a{display:block;width:75px;height:75px;margin:0;padding:0;line-height:0;-webkit-tap-highlight-color:transparent;}',
    '#' + ROOT_ID + ' img{display:block;width:75px;height:75px;max-width:none;margin:0;padding:0;border:0;}',
    '@media (min-width:641px){#' + ROOT_ID + ' .trip-float-reserve{display:none;}}',
    '@media print{#' + ROOT_ID + '{display:none;}}',
  ].join('\n');

  function text(v) {
    return v === undefined || v === null ? '' : String(v).trim();
  }

  // realtimeBookingId 는 대개 URL 이다(네이버 예약 · 네이버 지도 · 부킹플레이).
  // 숫자만 들어온 값은 부킹플레이 숙소 번호다(template-full-banner-image-simple 과 같은 규칙).
  // 프로토콜 없이 들어온 값도 링크가 되게 맞춘다.
  function bookingUrl(property) {
    var v = text(property && property.realtimeBookingId);
    if (!v || v === '#' || v === '#!') return '';
    if (/^\d+$/.test(v)) return BOOKINGPLAY_BASE_URL + v;
    if (/^https?:\/\//i.test(v)) return v;
    if (/^\/\//.test(v)) return 'https:' + v;
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#]|$)/i.test(v)) return 'https://' + v;
    return '';
  }

  // URL 쿼리에 그대로 붙는 값이라 토큰 형태만 통과시킨다 (플레이스홀더 한글 · 공백 차단).
  function consultUrl(property) {
    var id = text(property && property.tripPropertyId);
    var type = text(property && property.partnerType);
    if (!/^[A-Za-z0-9_-]+$/.test(id)) return '';
    if (CONSULT_PARTNER_TYPES.indexOf(type) === -1) return '';
    return CONSULT_BASE_URL + id;
  }

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function button(className, href, img, label) {
    var a = document.createElement('a');
    a.className = className;
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.title = label;
    var image = document.createElement('img');
    image.src = img;
    image.alt = label;
    a.appendChild(image);
    return a;
  }

  // 템플릿의 다른 우측 하단 고정 요소(맨 위로 등)가 버튼과 겹치지 않도록 버튼 높이를 <html> 에 알려 준다.
  // 예약하기는 모바일에서만 보이므로, 지금 화면폭에서 보이는 버튼 수로 계산하고 폭이 바뀌면 다시 계산한다.
  //   html[data-trip-float]   지금 보이는 버튼이 하나라도 있을 때만 붙는다 (값 = 보이는 버튼 수)
  //   --trip-float-offset     버튼 묶음 윗변 + 10px (그 위로 올리면 안 겹친다)
  // 템플릿 CSS 예: html[data-trip-float] .top-button { bottom: var(--trip-float-offset) !important; }
  function updateOffset(count) {
    var html = document.documentElement;
    if (!count) {
      html.removeAttribute('data-trip-float');
      html.style.removeProperty('--trip-float-offset');
      return;
    }
    html.setAttribute('data-trip-float', String(count));
    html.style.setProperty('--trip-float-offset', 6 + 75 * count + 10 + 'px');
  }

  var state = { reserve: false, consult: false };
  var mobileMql = null;

  function isMobile() {
    return mobileMql ? mobileMql.matches : false;
  }

  function refreshOffset() {
    updateOffset((state.reserve && isMobile() ? 1 : 0) + (state.consult ? 1 : 0));
  }

  function watchWidth() {
    if (mobileMql || !global.matchMedia) return;
    mobileMql = global.matchMedia(MOBILE_QUERY);
    if (mobileMql.addEventListener) mobileMql.addEventListener('change', refreshOffset);
    else if (mobileMql.addListener) mobileMql.addListener(refreshOffset);
  }

  function render(property) {
    if (!document.body) return;
    var old = document.getElementById(ROOT_ID);
    if (old) old.parentNode.removeChild(old);

    var reserve = bookingUrl(property);
    var consult = consultUrl(property);
    state.reserve = !!reserve;
    state.consult = !!consult;
    watchWidth();
    refreshOffset();
    if (!reserve && !consult) return;

    ensureStyle();
    var root = document.createElement('div');
    root.id = ROOT_ID;
    if (reserve) root.appendChild(button('trip-float-reserve', reserve, RESERVE_IMG, '예약하기'));
    if (consult) root.appendChild(button('trip-float-consult', consult, CONSULT_IMG, '상담하기'));
    document.body.appendChild(root);
  }

  global.TripFloatButtons = { render: render };
})(window);
