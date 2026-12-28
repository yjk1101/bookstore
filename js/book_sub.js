const API_KEY = 'AIzaSyD5uewGfiSnT6JLD9ajd96sy-ce-G4vsFM';

// 하루 동안 저장해 둔 데이터가 있으면 쓰고, 없으면 새로 요청
async function fetchWithCache(cacheKey, url) {
    const ONE_DAY = 24 * 60 * 60 * 1000;
    let saved = null;

    try {
        saved = JSON.parse(localStorage.getItem(cacheKey));
    } catch (error) {
        console.warn('저장된 데이터를 읽지 못했습니다:', error);
    }

    if (saved && Date.now() - saved.time < ONE_DAY) {
        return saved.data;
    }

    const response = await fetch(url);

    if (!response.ok) {
        // 한도 초과 등으로 실패하면 하루가 지난 데이터라도 사용
        if (saved) return saved.data;
        throw new Error(`HTTP 오류: ${response.status}`);
    }

    const data = await response.json();

    try {
        localStorage.setItem(cacheKey, JSON.stringify({ time: Date.now(), data }));
    } catch (error) {
        console.warn('데이터를 저장하지 못했습니다:', error);
    }

    return data;
}

// 검색어로 책 목록 조회
async function fetchBooks(q) {
    const params = new URLSearchParams({
        q,
        langRestrict: 'ko',
        maxResults: '30',
        key: API_KEY
    });

    const url = `https://www.googleapis.com/books/v1/volumes?${params}`;

    return fetchWithCache(`books:${q}`, url);
}

// 도서 ID로 책 한 권 조회
async function fetchBookById(id) {
    const params = new URLSearchParams({
        country: 'KR',
        key: API_KEY
    });

    const url = `https://www.googleapis.com/books/v1/volumes/${id}?${params}`;

    return fetchWithCache(`book:${id}`, url);
}

async function bookData2() {
    try {
        // 김애란 - 안녕이라 그랬어
        const data = await fetchBookById("VG9zEQAAQBAJ");

        // 요소 선택
        const subBookTitle = document.querySelector(".sub_book_tit");
        const subBookImg = document.querySelector(".sub_book_img");
        const subBookauthor = document.querySelector(".sub_book_author");
        const subBookpubliser = document.querySelector(".sub_book_publisher");
        const oriPrice = document.querySelector(".ori_price");
        const salePrice = document.querySelector(".sale_price");
        const subBookName = document.querySelector(".sub_book_name");
        const subAuthorName = document.querySelector(".sub_author_name");


        // 데이터에서 필요한 값 추출
        const { volumeInfo: v, saleInfo } = data;
        const title = v.title ?? '';
        const authors = v.authors?.join(', ') ?? '저자 미상';
        const publisher = v.publisher ?? '정보 없음';
        const thumbnail = (v.imageLinks?.thumbnail ?? '').replace('http://', 'https://');
        const price = saleInfo?.listPrice?.amount;
        const sale_price = saleInfo?.retailPrice?.amount;

        // 요소 생성 및 추가
        subBookImg.innerHTML = `<img src="${thumbnail}" alt="${title}">`
        subBookTitle.textContent += title;
        subBookauthor.textContent += authors;
        subBookpubliser.textContent += publisher;
        oriPrice.textContent += price ? Number(price).toLocaleString() + '원' : '정보 없음';
        salePrice.textContent += sale_price ? Number(sale_price).toLocaleString() + '원' : '정보 없음';

        subBookName.textContent += title;
        subAuthorName.textContent += authors;
    } catch (error) {
        console.log('에러발생', error);
    }
}
bookData2();

document.addEventListener("DOMContentLoaded", async function () {
    // 텍스트를 불러와서 요소에 넣어주는 공통 함수
    async function loadTextFile(filePath, elementId) {
        try {
            const response = await fetch(filePath);
            if (!response.ok) {
                throw new Error(`Failed to load ${filePath}`);
            }
            const data = await response.text();
            document.getElementById(elementId).innerHTML = data;
        } catch (error) {
            console.error("There was a problem with the fetch operation:", error);
        }
    }

    // 함수를 호출해서 각각 실행
    loadTextFile("./sub_txt/txt1.txt", "book_intro");
    loadTextFile("./sub_txt/txt2.txt", "book_table");
    loadTextFile("./sub_txt/txt3.txt", "book_author_intro");
});

async function bookData3(onLoaded) {
    try {
        const queries = [
            { q: "inauthor:김애란", sectionId: "book_slide1" },
            { q: "inauthor:이", sectionId: "book_slide2" },
            { q: "intitle:한국소설", sectionId: "book_slide3" },
            { q: "intitle:한국소설", sectionId: "ranking" },
        ];

        for (const { q, sectionId } of queries) {
            const data = await fetchBooks(q);
            const section = document.querySelector(`#${sectionId}`);
            if (!section) continue;

            // 구글 응답을 화면에서 쓰는 형식으로 변환
            const origin = (data.items ?? []).map(({ volumeInfo: v }) => ({
                title: v.title ?? '',
                authors: v.authors?.join(', ') ?? '저자 미상',
                thumbnail: (v.imageLinks?.thumbnail ?? '').replace('http://', 'https://')
            }));

            // 썸네일이나 제목이 없는 것은 제외
            const originFilter = origin.filter((val) => val.thumbnail && val.title);

            if (sectionId === "ranking") {
                const rankingList = section.querySelector(".ranking_list");
                if (!rankingList) continue;

                rankingList.innerHTML = '';
                for (let j = 0; j < 10; j++) {
                    const doc = originFilter[j];
                    if (!doc) break;

                    const li = document.createElement('li');

                    li.innerHTML = `
                        <span>${j + 1}</span>
                        <a href="index.html">${doc.title}</a>
                    `;

                    rankingList.appendChild(li);
                }
            } else {
                const boxElements = section.querySelectorAll(".swiper-slide");
                boxElements.forEach((box, i) => {
                    const doc = originFilter[i];
                    if (!doc) return;

                    // 요소 생성 및 추가
                    box.innerHTML = `
                        <a href="index.html" class="book_img"><img src="${doc.thumbnail}" alt="${doc.title}"></a>
                        <a href="index.html" class="book_tit"><p>${doc.title}</p></a>
                        <p class="book_author">${doc.authors}</p>
                        <p class="book_score"><span class="book_star"><i class="fa-solid fa-star"></i> 4.2</span> (567)</p>
                    `;
                });
            }

            onLoaded();
        }
    } catch (error) {
        console.error('에러 발생:', error);
    }
}

// 리뷰 더보기 처리
function initReviewMore(container) {
    const reviewMoreBtns = container.querySelectorAll('.review_more_btn');

    reviewMoreBtns.forEach(btn => {
        const reviewBody = btn.closest('.review_body');
        const reviewText = reviewBody.querySelector('p');

        if (!reviewText) return;

        // 실제 내용 높이 확인
        if (reviewText.scrollHeight <= 90) {
            reviewText.style.height = 'auto';
            btn.style.display = 'none';
        } else {
            // 90px보다 크면 다시 90px로 설정
            reviewText.style.height = '90px';
            btn.style.display = 'block';
        }

        // 기존 이벤트가 중복 등록되지 않도록 한 번만 등록
        if (btn.dataset.initialized) return;

        btn.dataset.initialized = 'true';

        btn.addEventListener('click', () => {
            reviewText.style.height = 'auto';
            btn.style.display = 'none';

            // [수정] 더보기 클릭 시 리뷰 내용이 펼쳐지면서 늘어난 높이만큼 탭 컨테이너(section) 높이 재계산
            const section = btn.closest('.tab_auto');
            if (section) {
                const activeContent = section.querySelector('.tabcontent:not([style*="display: none"])');
                if (activeContent) {
                    const contentHeight = activeContent.scrollHeight;
                    section.style.height = (contentHeight + 60) + 'px';
                }
            }
        });
    });
}


function waitForImagesLoaded(container) {
    const images = container.querySelectorAll('img');

    if (images.length === 0) {
        return Promise.resolve();
    }

    const promises = Array.from(images).map(img => {
        if (img.complete) {
            return Promise.resolve();
        }

        return new Promise(resolve => {
            img.onload = resolve;
            img.onerror = resolve;
        });
    });

    return Promise.all(promises);
}

// 텝 높이 처리
function initTabAuto() {
    const tabAutos = document.querySelectorAll('.tab_auto');
    const updateHeights = [];

    for (const section of tabAutos) {
        const tabMenu = section.querySelectorAll('.tab_menu li');
        const tabContent = section.querySelectorAll('.tabcontent');

        if (tabContent.length === 0) continue;

        let currentIndex = 0;

        // 첫 번째 콘텐츠만 표시
        tabContent.forEach((tc, j) => {
            tc.style.display = j === 0 ? 'block' : 'none';
        });

        // 탭 높이 계산
        async function setTabHeight(index) {
            const activeContent = tabContent[index];

            if (!activeContent) return;

            // 탭을 보여준 상태에서 리뷰 높이 계산
            initReviewMore(activeContent);

            // 이미지 로드 대기
            await waitForImagesLoaded(activeContent);

            // 기다리는 동안 다른 탭으로 바뀌었으면 중단
            if (index !== currentIndex) return;

            // 이미지 로드 후 리뷰 높이 다시 계산
            initReviewMore(activeContent);

            const contentHeight = activeContent.scrollHeight;

            section.style.height = (contentHeight + 60) + 'px';
        }

        // 탭 클릭
        tabMenu.forEach((tm, i) => {
            tm.addEventListener('click', async e => {
                e.preventDefault();
                currentIndex = i;

                // active
                tabMenu.forEach(item => {
                    item.classList.remove('active');
                });

                tm.classList.add('active');


                // 모든 탭 숨기기
                tabContent.forEach(tc => {
                    tc.style.display = 'none';
                });

                // 클릭한 탭 표시
                tabContent[i].style.display = 'block';


                // 탭을 클릭할 때마다 리뷰 높이 + 탭 높이 재계산
                await setTabHeight(i);
            });
        });

        // 초기 높이
        setTabHeight(0);
        updateHeights.push(() => setTabHeight(currentIndex));
    }

    // 현재 열린 탭의 높이를 다시 계산하는 함수
    return () => updateHeights.forEach((update) => update());
}

async function init() {
    // 책 데이터를 기다리지 않고 탭을 먼저 동작시킴
    const updateTabHeights = initTabAuto();

    // 책 목록이 들어올 때마다 탭 높이 다시 계산
    await bookData3(updateTabHeights);
}
init();