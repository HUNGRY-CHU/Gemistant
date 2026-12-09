# Gemini Vault Assistant — 아키텍처 및 빌드 가이드

안드로이드와 데스크톱 옵시디언에서 모두 작동(`isDesktopOnly: false`)하며, **오케스트레이션 모델과 실행 모델 분리(안티그래비티 방식)**를 통해 토큰 비용 절감과 편집 정확도를 동시에 확보하도록 설계된 플러그인입니다.

---

## 1. 오케스트레이션 vs 실행 모델 분리 (Dual-Model Architecture)

```text
사용자 요청
  └─▶ [오케스트레이션 모델] (예: gemini-4-hydrogen / thinking: medium)
        │  - 계획 수립, 메타데이터 탐색(list_files, search_notes, get_note_outline)
        │  - 최종 답변 종합 및 사용자 소통
        │
        ├─▶ delegate_research ──▶ [실행 서브에이전트: 연구] (예: gemini-4-neon / thinking: low)
        │                            - 독립 컨텍스트에서 read_note로 대량 본문 정밀 읽기
        │                            - 핵심 요약 + 파일 경로/라인 번호만 오케스트레이터에 반환
        │
        └─▶ delegate_edit ──────▶ [실행 서브에이전트: 편집] (예: gemini-4-neon / thinking: low)
                                     - 대상 노트 read_note 후 propose_edit / propose_create_note 호출
                                     - LCS Diff 카드 생성(파일 즉시 수정 X) → 승인 대기열 등록
```

### 왜 이 구조가 토큰 비용과 정확도 모두에 유리한가?
- **대량 원문 격리**: 수백~수천 줄의 노트 원문은 저렴하고 빠른 **실행 모델**의 일회성 서브에이전트 컨텍스트 안에서만 읽고 버립니다. 오케스트레이터의 누적 대화 기록에는 압축된 결과 보고서만 남기 때문에 멀티턴 비용이 급감합니다.
- **역할별 추론 깊이 분리**: 계획·종합을 맡는 오케스트레이션 모델과 기계적 탐색·패치 생성을 맡는 실행 모델의 `Thinking Level`을 각각 다르게 지정할 수 있습니다.
- **단일 모델 전환 지원**: 사이드 뷰 상단/툴바의 **`듀얼 모델 ON / 단일 모델`** 버튼으로 간단한 질문 시 즉시 전환할 수 있습니다.

---

## 2. 토큰 절감 + 정확도 유지 전략

1. **3단계 점진적 노트 탐색 (Progressive Disclosure)**
   - `search_notes` / `list_files`(경로·태그·라인 스니펫) → `get_note_outline`(로컬 `MetadataCache`로 헤딩/라인 번호/프론트매터 키 조회) → `read_note`(`start_line`~`end_line` 구간 읽기) 순서로 불필요한 본문 전송을 막습니다.
2. **Patch 기반 부분 수정 (`propose_edit`)**
   - 노트 전체를 다시 출력하지 않고 `{ old_text, new_text, start_line_hint }` 조각만 생성합니다.
   - `old_text`가 노트에서 정확히 1회만 매칭되는지 검증하며, 모호하거나 불일치하면 라인 힌트를 반환해 실행 모델이 즉시 재확인·수정합니다.
3. **오래된 도구 결과 자동 경량화 (`pruneHistoryForRequest`)**
   - 최근 N턴(`pruneKeepRecentTurns`)이 지난 오래된 `read_note` / `search_notes` 결과는 다음 API 요청 시 짧은 요약 표시로 치환합니다.
4. **오케스트레이션 / 실행 토큰 분리 집계**
   - `usageMetadata`를 오케스트레이터와 실행 모델별로 나누어 메시지 하단과 헤더에 실시간 표시합니다.

---

## 3. 수정 전 확인(Diff) 및 안전 적용

- 모든 수정은 즉시 저장되지 않고 사이드 뷰에 **LCS Diff 카드**로 표시됩니다.
- 사용자가 **[적용]** 또는 **[모두 적용]**을 누르면 `vault.process()`를 통해 `baseHash`가 변하지 않았는지 검증한 뒤 원자적으로 반영합니다(수동 편집 충돌 시 덮어쓰기 차단).

---

## 4. 빌드 및 설치 방법

> 현재 PC에 Node.js가 설치되어 있지 않다면 [Node.js LTS](https://nodejs.org/)를 먼저 설치하세요.

```bash
npm install
npm run build
```

빌드 후 `manifest.json`, `main.js`, `styles.css` 3개 파일을 옵시디언 보관함의 `.obsidian/plugins/gemini-vault-assistant/` 폴더에 복사하면 데스크톱 및 안드로이드에서 바로 사용할 수 있습니다.
