# HSK 학습·시험 안내 사이트

## 세션을 시작하면

- `TODO.md`(남은 작업 목록)를 먼저 읽고, 사용자에게 아직 남은 항목을 짧게 상기시켜 주세요.
- 작업을 끝내거나 새로 미룬 일이 생기면 `TODO.md`를 함께 갱신하세요.

## 구조

- 정적 사이트(서버 없음): `index.html`, `app.js`(화면·라우팅·기본 콘텐츠), `styles.css`, `cms.js`(사이트 관리 화면).
- 첫 화면 판다: `panda.js`가 three.js(MIT, 0.170.0, `vendor/three`에 넣어 둠)로 실시간으로 그립니다. 모델 파일은 없고 모양·색·동작이 모두 코드에 있습니다. 느린 컴퓨터(초당 26장 미만)와 그래픽 장치가 없는 컴퓨터에서는 3D 대신 미리 찍은 `panda-move.webm`(투명 배경, 5.2초 반복, 798×626, 초당 30장)을 자동으로 보여 주고 2주 동안 기억합니다(`localStorage`의 `hsk-panda-slow`). 사파리는 투명 영상을 못 보여 줘서 화질만 낮춥니다. `panda.webp`는 3D가 뜨기 전이나 안 되는 기기에서 보이는 정지 그림이라, 모양을 바꾸면 `hskPanda.still(1.12)` 장면으로 다시 만들고, 영상도 `hskPanda.still(초,-1,true)`로 0~5.2초를 찍어 다시 만들어야 합니다.
- AI 튜터: `tutor.js`·`tutor.css`(오른쪽 아래 로봇 버튼과 대화창, AllMyExam에서 옮겨 옴). `app.js`의 `window.hskTutorContext`로 지금 보는 강의를 알려 줍니다. 답은 `api/claude/chat/completions.js`(Vercel에 배포했을 때) → AllMyExam 서버 순으로 받으며, API 키는 서버 환경변수 `CLAUDE_API_KEY`에만 둡니다.
- 단어 탭: `vocab.js`(범위 선택·단어 목록·플래시카드·시험·따라 쓰기·인쇄, Satapsite의 SAT Vocabulary를 본뜸), 스타일은 `styles.css` 끝부분. 단어는 급수별 CSV(`vocab/hsk1.csv`, 열: 단어, 병음, 한국어 뜻, 영어 뜻, 예문, 예문 뜻, 선택 DAY)이고 `LISTS.vocab`에 등록된 급수만 열립니다. 따라 쓰기의 획순은 Hanzi Writer(MIT)와 그 글자 자료(Arphic Public License)를 jsDelivr에서 버전을 고정해 불러옵니다. 주소는 `#vocab-1` ~ `#vocab-6`, `#vocab-7-9`.
- 실전 모의고사: `mock.js`·`mock.css`(모의시험 > 실전 모의고사 탭과 전체 화면 응시 페이지 `#exam-hsk1-1`). 문제는 `mock/<id>.json`에 있고, `mock.js`의 `EXAMS`에 한 줄 추가하면 목록에 나옵니다. 중국어 문장은 단어마다 띄어 쓰고 병음은 파일 안 `pinyin`에서 찾습니다. 영역은 `section`(`listening`·`reading`·`writing`·`translation`·`speaking`)으로 나누고, 같은 부분의 두 번째 묶음에는 `"cont":true`를 씁니다. 지문이나 녹음 하나에 문제가 여러 개면 `items` 대신 `groups`를 씁니다. `sent`·`essay`·`short`·`speak` 유형은 자동 채점하지 않고 예시 답안(`a`)을 보여 줍니다. 사진은 `mock/img`에 있습니다(480×360). 흰 여백 없이 네모를 꽉 채우고, 흰 배경 물건 사진은 옅은 회색(#eef1f2) 바탕을 깔아 모두 같은 크기로 보이게 합니다. 응시 화면의 틀·페이지 구분·버튼 이름(중국어)은 공식 데모(hsk3demo.chinesetest.cn)와 같게 유지합니다. 공식 시험의 로고·문제·사진·음성은 쓰지 않습니다. 듣기는 `mock/audio/index.json`에 있는 문장이면 mp3로(문장마다 하나, 파일 이름은 말하는 사람과 문장으로 만든 해시), 없으면 브라우저 목소리로 읽습니다. 지금은 목록이 비어 있습니다.
- AI 음성: `voice.js`(브라우저) → `api/tts.js`(Vercel 서버) → 화산엔진(豆包语音, `VOLC_API_KEY`), 안 되면 BytePlus, Azure Speech, ElevenLabs, 모두 안 되면 기기 목소리(키가 있는 것만, 순서는 `TTS_FIRST`로 바꿈). 키는 Vercel 환경변수에만 둡니다(이름은 `api/tts.js` 맨 위). 읽는 사람은 셋입니다: `a` 안내(第N题·问：·시작 안내, `mock.js`), `f` 여자, `m` 남자(문제 파일의 `said`에 적힌 대로). 목소리 ID는 `content.json`의 `voice`(`a`·`f`·`m`)에 두고 관리 화면 [🎙 AI 음성](`cms.js`의 `drawVoice`)에서 바꿉니다. ID 모양으로 모델을 고릅니다(`S_…`는 Voice Replication, `…_v3_…`는 TTS 3.0, 그 밖의 `…_bigtts`는 TTS 1.0·2.0, `api/_voice.js`의 `models`). 키에 켜지지 않은 모델이면 다음 목소리(TTS 3.0·1.0 기본 목소리)로 넘어갑니다. Vercel Blob 저장소(Public)가 프로젝트에 연결되어 있으면(새 저장소는 `BLOB_STORE_ID`, 예전 것은 `BLOB_READ_WRITE_TOKEN`) 만든 mp3를 Vercel Blob(`tts/<해시>.mp3`)에 저장하고 다음부터 그것을 읽어서, 같은 문장은 배포를 다시 해도 한 번만 요금이 듭니다. 사이트에 있는 문장(`mock/*.json`, `vocab/*.csv`, `leveltest/questions.csv`)만 읽어 줍니다. `vercel.json`이 그 파일들과 `content.json`을 함수에 함께 넣습니다. TTS 3.0으로 목소리를 등록하는 `api/voice-clone.js`도 있지만 3.0은 기업 인증이 있어야 켜집니다.
- 모의고사 AI 채점: 결과 화면에서 문장·작문·번역·말하기에 [AI 채점]·[AI로 모두 채점]이 있습니다(`mock.js`의 `grade`·`brief`·`MARKER`). AI 튜터와 같은 서버로 보내고(`tutor.js`의 `HSKTutor.complete`), 10점 만점 점수·짧은 평가·고친 답·고칠 점을 받아 직접 채점처럼 총점에 넣습니다(직접 채점 버튼으로 바꿀 수 있음). 그림은 AI가 보지 못하므로 예시 답안으로 그림 내용을 알려 줍니다. 말하기는 글로 채점합니다: 시작 화면에서 받아 적기를 켜면(`localStorage`의 `hsk-mock-stt`, 기본은 꺼짐) 녹음하는 동안 브라우저 음성 인식이 글자로 바꾸고(이때 소리가 브라우저 회사 서버로 감), 끄면 결과 화면에서 말한 내용을 직접 적습니다.
- 모의고사 만들기 도구: `tools/mockbuild.py`(간단한 원본 글 → `mock/<id>.json`, 1~6급의 공식 구성(문항 수·묶음)과 보기 수(1~3급 3개, 4급 이상 4개)·해설(5·6급 필수), 고르기 문제의 정답이 B·C·D·E처럼 차례대로 이어지지 않는지를 검사, 1·2급은 단어마다 병음을 단어장에서 찾아 넣고 없는 단어를 알려 줌), `tools/difficulty.py`(급수 안 단어 비율과 지문 길이를 공식 샘플과 비교). 원본 글 형식은 `mockbuild.py` 맨 위 설명을 보세요.
- 모의시험 탭의 시험 목록은 급수를 먼저 고르고 그 급수의 회차만 보여 줍니다(`app.js`의 `mockPicker`, `mock.js`의 `panel(kind,level)`). `EXAMS`에 추가하면 해당 급수에 저절로 나옵니다. 마지막에 고르거나 연 급수를 기억합니다(`localStorage`의 `hsk-mock-level`).
- 스피킹 모의고사(`mock/hsk3s-1.json` ~ `hsk6s-5.json`, 급수마다 5회): `EXAMS`와 문제 파일에 `"oral":true`를 쓰고, 파트마다 `task`(3급 `repeat`·`picture`·`answer`, 4~6급 `retell`·`picture`·`answer`)를 적습니다. 3급은 문항마다 배점 `w`(따라 말하기·그림 1, 대답 3.5)를 둡니다. 실전 모드는 `mock.js`의 `runOral()`이 문제마다 녹음 한 번(`said`) → 준비(`prep`초, 없으면 건너뜀) → 삐 소리 → 답하기(`secs`초) 순서로 진행합니다. 시간과 그림 수는 공식 샘플 시험지(2026-12-16 확인)와 같게 둡니다.
- 쓰기만 푸는 시험(`mock/hsk2w-1.json` ~ `hsk6w-1.json`): `EXAMS`에 `only:'writing'`을 쓰면 모의시험 탭의 [쓰기만 풀기]에 따로 나옵니다. 문제 형식은 일반 모의고사의 쓰기와 같고, 문항 수·시간·최소 글자 수는 공식 샘플 시험지와 같게 둡니다.
- 모의고사 복습용: `review.js`·`review.css`(모의시험 카드의 [복습용], 주소 `#review-hsk1-1`). Satapsite의 복습 화면(`ReviewStudyView`)을 본뜬 화면으로, 같은 `mock/<id>.json`을 한 문제씩 풀고 바로 채점합니다. 주소 처리·소리·문제 그리기는 `mock.js`의 `kit`을 받아 씁니다. [분석]·[단어]·[단어장]은 `vocab/*.csv`에서 단어를 찾아 자동으로 만들고(`HSKVocab.dictionary`·`embed`), 문제에 `"why":[{"ko":…,"en":…},…]`(보기 순서대로)를 넣으면 보기별 이유가 [분석]에 함께 나옵니다. 그림·O/X 문제와 여러 문제가 보기를 함께 쓰는 문제는 `"note":{"ko":…,"en":…}` 하나로 정답 이유를 씁니다. [해설]의 "정답 이유"에는 `note`나 정답 보기의 `why`가 나옵니다(원본 글에서는 `W`·`N` 줄). 푼 기록과 필기는 브라우저에만 저장됩니다(`hsk-review:<id>`, `hsk-review-ink:<id>`). 이 화면에서는 AI 튜터가 보이고, `HSKReview.context()`로 보고 있는 문제를 알려 줍니다.
- 나의 목표 급수 찾기: `level.js`·`level.css`(주소 `#find-level`). 급수마다 듣기 4·독해 4문제를 풀고 결과에 따라 위아래 급수로 옮겨 가며 목표 급수를 추천합니다. 문제는 `leveltest/questions.csv`에 한 줄에 하나씩 있고(`세트` 1·2, 새로 풀 때마다 번갈아 나옴), `음성` 칸에 mp3 이름을 쓰면 `leveltest/audio/`에서 찾아 재생합니다(비우면 브라우저 목소리). 급수는 엑셀이 날짜로 바꾸지 않게 `7~9`로 씁니다. 1~2급은 단어마다 띄어 쓰고 병음은 `leveltest/pinyin.csv`에서 찾습니다.
- 운영자가 고친 내용은 `content.json`에 저장되고, 업로드 파일은 `uploads/`에 들어갑니다. `content.json`의 목록이 비어 있으면 `app.js`의 `DEFAULT_LISTS`가 쓰입니다.
- 새 목록을 추가할 때는 `app.js`의 `DEFAULT_LISTS`와 `cms.js`의 `LIST_SCHEMAS`를 함께 추가해야 합니다.
- 페이지는 해시 주소로 나뉩니다(`#levels`, `#teachers`, `#homework` 등). 탭 주소는 `app.js`의 `TAB_ROUTES`를 참고하세요.

## 작성 규칙

- 모든 문구는 한국어·영어·중국어 3개 언어입니다. HTML은 `data-en`/`data-zh` 속성을, JS는 `tri(ko,en,zh)`/`tx(...)`를 씁니다.
- 시험 정보(문항 수, 시간, 점수, 링크)는 공식 출처(chinesetest.cn, hskmock.com)에서 확인한 것만 넣고, 확인한 날짜를 주석에 남기세요.
- 문구는 담백하게 쓰세요. 같은 안내 문구를 페이지마다 반복하지 말고, 파스텔 장식 색은 쓰지 않습니다.
