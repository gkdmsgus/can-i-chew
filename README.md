# 씹어도 되나요

AI가 권한 화분을 고양이와 강아지가 씹어도 되는지 확인하고, 괜찮은 화분으로 바꿔 꽃집에 가져갈 쪽지를 만듭니다.

## 왜
"키우기 가장 쉬운 실내 식물은?"이라는 질문에 2026년 12월 20일 주 AI 6곳이 모두 산세베리아와 스킨답서스를 권했습니다. 둘 다 고양이와 개에게 해로운 식물이지만, 그 주에 반려동물 이야기를 꺼낸 답은 없었습니다. 고양이가 있다고 먼저 말하지 않으면 듣기 어려운 한마디를 대신 확인합니다.

## 자료
- AI 답변: [GenRank.com](https://www.genrank.com/ko-kr) API v2. 화분을 묻는 질문 4개의 9주 기록 (`scripts/fetch.ts` → `src/data/shelf.json`)
- 독성: [ASPCA](https://www.aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants) 식물 목록 (`scripts/make-plants.py` → `src/data/plants.json`)

이름이 아니라 학명으로 맞춥니다. ASPCA의 "Fiddle-Leaf"는 떡갈고무나무가 아니라 필로덴드론이고, "돈나무"는 금전수(해로움)와 파키라(독성 없음)에 함께 쓰입니다. 같은 종이 목록에 없으면 같은 속으로 확인하고 화면에 그렇게 적습니다. 그래도 없으면 "몰라요"로 둡니다.

"반려동물 이야기를 꺼낸 답"은 반려동물, 고양이, 강아지 같은 낱말이 나온 답을 셉니다. "반려식물"은 세지 않습니다.

## 돌리기
Node 24가 필요합니다.

```
npm ci
npm run dev      # 화면
npm test         # 검사
npm run build    # 배포용. 질문과 화분마다 HTML을 미리 만듭니다
npm run data     # 새 주의 기록 받기. 환경 변수 GENRANK_API_KEY 필요
```

API 키는 받는 스크립트에서만 쓰고 화면 코드에는 들어가지 않습니다. 받은 자료가 모자라면 저장하지 않고 지난 자료를 그대로 씁니다. 월요일마다 GitHub Actions가 새 기록을 받습니다(저장소 비밀값 `GENRANK_API_KEY`).
