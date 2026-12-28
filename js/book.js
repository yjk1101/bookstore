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

async function fetchBooks(q) {
    const API_KEY = 'AIzaSyD5uewGfiSnT6JLD9ajd96sy-ce-G4vsFM';

    const params = new URLSearchParams({
        q,
        langRestrict: 'ko',
        maxResults: '30',
        key: API_KEY
    });

    const url = `https://www.googleapis.com/books/v1/volumes?${params}`;

    return fetchWithCache(`books:${q}`, url);
}

async function bookData() {
    try {
        // query와 section ID를 매핑
        const queries = [
            { q: "intitle:최신", sectionId: "section1" },
            { q: "intitle:베스트", sectionId: "section2" },
            { q: "intitle:바이브 코딩", sectionId: "section3" },
            { q: "intitle:자기", sectionId: "section4" },
            { q: "intitle:오디세이", sectionId: "section5" },
            { q: "intitle:지금", sectionId: "section7" }
        ];

        for (const { q, sectionId } of queries) {
            const data = await fetchBooks(q);
            const section = document.querySelector(`#${sectionId}`);
            const boxElements = section.querySelectorAll(".swiper-slide");

            // 구글 응답을 화면에서 쓰는 형식으로 변환
            const origin = (data.items ?? []).map(({ volumeInfo: v }) => ({
                title: v.title ?? '',
                authors: v.authors?.join(', ') ?? '저자 미상',
                contents: v.description ?? v.title ?? '',
                thumbnail: (v.imageLinks?.thumbnail ?? '').replace('http://', 'https://')
            }));

            // 썸네일이나 제목이 없는 것은 제외
            const originFilter = origin.filter((val) => val.thumbnail && val.title);
            
            if (sectionId === "section2") {
                boxElements.forEach((box, i) => {
                    for (let j = 0; j < 9; j++) {

                        const bookIndex = i * 9 + j;
                        const doc = originFilter[bookIndex];

                        if (!doc) break;

                        const book = document.createElement("div");
                        book.classList.add("slide_content2");

                        book.innerHTML = `
                            <a href="sub.html" class="book_img"><img src="${doc.thumbnail}" alt="${doc.title}"></a>
                            <span class="num">${bookIndex + 1}</span>
                            <div class="book_info">
                                <a href="sub.html" class="book_tit"><p>${doc.title}</p></a>
                                <p class="book_author">${doc.authors}</p>
                                <p class="book_score"><span class="book_star"><i class="fa-solid fa-star"></i> 4.3</span> (1234)</p>
                            </div>
                        `;

                        box.appendChild(book);
                    }
                });
            }
            
            else if (sectionId === "section3") {
                const bookElements = section.querySelectorAll(".book_item");
                
                bookElements.forEach((box, i) => {
                    const doc = originFilter[i];
                    if (!doc) return;

                    // 요소 생성 및 추가
                    box.innerHTML = `
                        <a href="sub.html" class="book_img"><img src="${doc.thumbnail}" alt="${doc.title}"></a>
                        <a href="sub.html" class="book_tit"><p>${doc.contents.substring(0, 60)}</p></a>
                    `;
                });
            }

            else if (sectionId === "section4") {
                const backgroundColors = ["#0E6434", "#745C14", "#7B043C", "#273563", "#158843", "#dd6f08"];

                boxElements.forEach((box, i) => {
                    for (let j = 0; j < 3; j++) {

                        const bookIndex = i * 3 + j;
                        const doc = originFilter[bookIndex];

                        if (!doc) break;

                        const bgColor = backgroundColors[bookIndex % backgroundColors.length];

                        const book = document.createElement("div");
                        book.classList.add("slide_content");

                        book.innerHTML = `
                            <div class="book_img_box">
                                <div class="book_img_bg" style="background-color: ${bgColor};"></div>
                                <a href="sub.html" class="book_img"><img src="${doc.thumbnail}" alt="${doc.title}"></a>
                            </div>
                            <a href="sub.html" class="book_tit"><p>${doc.contents.substring(0, 60)}</p></a>
                            <a href="sub.html" class="book_author"><p>${doc.title}</p></a>
                        `;

                        box.appendChild(book);
                    }
                });
            }

            else {
                boxElements.forEach((box, i) => {
                    const doc = originFilter[i];
                    if (!doc) return;

                    // 요소 생성 및 추가
                    box.innerHTML = `
                        <a href="sub.html" class="book_img"><img src="${doc.thumbnail}" alt="${doc.title}"></a>
                        <a href="sub.html" class="book_tit"><p>${doc.title}</p></a>
                        <p class="book_author">${doc.authors}</p>
                        <p class="book_score"><span class="book_star"><i class="fa-solid fa-star"></i> 4.2</span> (567)</p>
                    `;
                });
            }
        }
    } catch (error) {
        console.error('에러 발생:', error);
    }
}

bookData();
