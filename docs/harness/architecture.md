# 구조

```
GenRank API ─ scripts/fetch.ts ─┐
                                ├→ src/data/*.json → src/shelf.ts → src/App.tsx → 화면
ASPCA 목록 ── scripts/aspca.py ─┘   (만들어진 자료)    (셈과 규칙)     (보이기)
              scripts/make-plants.py
```

| 자리 | 맡은 일 | 하지 않는 일 |
|---|---|---|
| `src/shelf.ts` | 화분 이름 맞추기, 반려동물 이야기 찾기, 바꿀 화분 고르기 | 화면, 저장, 네트워크 |
| `src/calendar.ts`, `src/note.ts` | 달력 파일, 꽃집 쪽지 | 화면 상태 |
| `src/Draw.tsx` | 화분과 동물 그림 | 판정 |
| `src/App.tsx` | 화면과 이 기기에 저장하기(`localStorage`) | 새 규칙 만들기, 바깥 주소 부르기 |
| `scripts/` | 자료 받기, 페이지·그림 만들기 | 화면에서 불리기 |

## 방향
- `App` → `Draw`, `note`, `calendar`, `shelf` → `data`. 거꾸로 부르지 않는다.
- `scripts`는 `src`를 불러 쓰지만 `src`는 `scripts`를 모른다.
- 화면에 새 숫자가 필요하면 `shelf.ts`에 함수를 만들고 테스트를 붙인 다음 부른다.

`test/harness.test.ts`가 이 방향을 검사한다.

## 주소와 미리 만든 페이지
- `/` 첫 화면, `/q/<질문>/` 질문, `/p/<화분>/` 화분. `scripts/pages.ts`가 빌드 뒤에 HTML로 만든다.
- 그래서 `App`은 서버에서도 그려진다. 처음 그릴 때 `window`, `localStorage`, 오늘 날짜를 읽지 않는다. `useEffect` 안에서 읽는다.
- 새 종류의 주소를 만들면 `pages.ts`에서 제목, 설명, 공유 그림을 함께 정한다.
