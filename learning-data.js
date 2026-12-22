// 학습 대상, 트랙, 단계 순서, 안내 문구 및 자료 링크를 이 파일에서 관리합니다.
window.SSAFY_LEARNING = {
  "types": [
    {
      "id": "major",
      "label": "SW전공",
      "detail": "SW전공으로 합격했어요",
      "tracks": [
        "application",
        "physical"
      ]
    },
    {
      "id": "other",
      "label": "SW비전공",
      "detail": "SW비전공으로 합격했어요",
      "extra": "마이스터고 출신이에요",
      "tracks": [
        "application",
        "physical"
      ]
    }
  ],
  "tracks": [
    {
      "id": "application",
      "label": "AI Application Track",
      "detail": "Python과 Java 기초"
    },
    {
      "id": "physical",
      "label": "Physical AI Track",
      "detail": "Python, Java, C·C++ 기초"
    }
  ],
  "copy": {
    "guide": [
      "입과 전 차근차근 준비해 볼까요?",
      "아래 순서에 따라 나에게 맞는 사전학습을 시작해 보세요!"
    ],
    "completionNote": "이 화면은 내가 표시한 학습 완료 기록이에요. 공식 학습 이수 인증이나 수료 판정과는 별개예요."
  },
  "downloads": {
    "study-garden-prompt.txt": "당신은 지금부터 HTML, CSS, JavaScript 기반의 간단한 SW 프로그램을 만들어주는 AI 개발 도우미입니다.\n아래 요구사항을 기반으로 하나의 HTML 파일 안에 전체 코드를 완성해 주세요.\n\n**○ 개발 프로그램 : 나만의 학습 정원 (My Study Garden)**\n\n**○ 프로그램 소개**\n- 매일의 학습 내용을 기록하고, 학습 활동에 따라 나만의 정원을 채워 나가는 학습 관리 프로그램\n- 누적 학습 기록과 성장 현황을 시각적으로 확인할 수 있도록 구현\n\n**○ 기본 화면 구성**\n- 제목 : 🌱 My Study Garden\n- 부제 : \"매일의 작은 배움으로 나만의 정원을 키워보세요.\"\n- 가운데 정렬, 최대 너비 약 1,000px\n- 성장 대시보드, 학습 캘린더, 학습 기록 입력 영역, 학습 기록 목록을 카드 형태로 구분해 배치\n\n**○ 학습 기록 입력 영역**\n- 날짜 입력 → 페이지 로드 시 오늘 날짜 자동 설정\n- 학습 분야 선택\n  - \n  - \n  - \n  - \n- 오늘의 학습 주제\n- 오늘의 학습시간 (분 단위)\n- 오늘 새롭게 배운 내용\n- 어려웠던 점 또는 궁금한 점\n- 버튼\n  - \n  - \n\n**○ 학습 캘린더 (학습 잔디)**\n- GitHub Contribution Graph와 유사한 형태로 날짜별 학습 활동을 시각화\n- 이전 달과 다음 달로 이동할 수 있는 기능 제공\n- 날짜별 누적 학습시간에 따라 색상을 다르게 표시\n  - 학습 기록 없음 : 회색\n  - 1~30분 : 연한 초록색\n  - 3~60분 : 초록색\n  - 61~120분 : 진한 초록색\n  - 121분 이상 : 매우 진한 초록색\n- 날짜를 클릭하면 해당 날짜의 학습 기록을 확인할 수 있도록 구현\n- 학습 기록을 추가, 수정, 삭제하면 캘린더에 즉시 반영\n\n**○ 성장 대시보드**\n- 누적 학습일\n- 누적 학습시간\n- 현재 연속 학습일\n- 최장 연속 학습일\n- 전체 학습 기록 수\n- 학습 분야별 누적 학습시간을 막대그래프로 표시\n- 모든 통계는 저장된 학습 기록을 기반으로 자동 계산\n\n**○ 학습 성장 시스템**\n- 학습 기록이 있는 날짜마다 경험치(XP) 10점 부여\n- 하루에 여러 개의 학습 기록을 작성하더라도 경험치는 하루에 한 번만 부여\n- 누적 경험치에 따라 성장 단계 표시\n  - Lv.1 : 씨앗 (0\\~40 XP)\n  - Lv.2 : 새싹 (50\\~90 XP)\n  - Lv.3 : 어린잎 (100\\~140 XP)\n  - Lv.4 : 작은 나무 (150\\~190 XP)\n  - Lv.5 : 성장하는 나무 (200 XP 이상)\n- 현재 레벨에 해당하는 이모지와 성장 단계 표시\n- 다음 레벨까지 남은 경험치를 Progress Bar 형태로 표시\n- 최고 레벨에 도달하면 성장 완료 메시지 표시\n- 새로운 학습 기록을 저장하면 학습을 응원하는 메시지 표시\n\n**○ 학습 기록 목록**\n- 저장된 학습 기록을 최신 날짜 순으로 표시\n- 날짜, 학습 분야, 학습 주제, 학습시간 표시\n- 기록을 클릭하면 상세 내용을 확인할 수 있도록 구현\n- 날짜별 검색 기능\n- 학습 분야별 필터링 기능\n- 학습 기록 수정 및 삭제 기능\n\n**○ 기능 요구사항**\n- localStorage 사용 (key는 my_study_garden으로 설정)\n- 페이지를 새로고침하거나 브라우저를 종료한 후 다시 실행해도 기존 학습 기록 유지\n- 필수 입력 항목이 누락된 경우 안내 메시지 표시\n- 학습시간은 1 이상의 정수만 입력 가능하도록 설정\n- 기록 삭제 시 확인 메시지 표시\n- 기록 추가, 수정, 삭제 시 학습 캘린더, 통계, 경험치 및 성장 단계 자동 업데이트\n- 전체 학습 기록을 JSON 파일로 백업하는 기능\n- 백업한 JSON 파일을 불러와 기존 기록을 복원하는 기능\n- 백업 파일의 형식이 올바르지 않은 경우 안내 메시지 표시\n- 최초 실행 시에는 학습 기록이 없는 상태로 시작\n\n**○ 기본 디자인**\n- 전체적으로 자연과 정원을 연상시키는 연한 초록색 및 파스텔톤 사용\n- 카드(박스)는 흰색 배경 + 약한 그림자 + 둥근 모서리\n- 성장 단계에 따라 씨앗, 새싹, 나무 등의 이모지 활용\n- 학습 현황과 성장 단계가 한눈에 들어오도록 구성\n- 버튼은 심플하고 가독성 좋게 디자인\n\n**○ 결과물 형태**\n- 외부 라이브러리 및 외부 API 사용 금지\n- HTML, CSS, JavaScript를 하나의 HTML 문서 안에 작성\n- 이해하기 쉬운 한국어 주석 포함\n- 별도의 개발 환경 설치 없이 웹 브라우저에서 실행 가능하도록 구현\n- 코드 생략 없이 전체 코드를 작성\n- 코드 작성 후 HTML 파일 저장 방법과 실행 방법을 초보자도 이해할 수 있도록 간단히 안내\n\n이제 위 요구사항을 기준으로 전체 코드를 작성해 주세요."
  },
  "stages": [
    {
      "id": "thinking",
      "title": "수학적 사고력 이해",
      "hours": 2,
      "description": "프로그래밍에 필요한 논리와 수학을 익히고, 명제와 증명의 기초를 이해해요.",
      "image": "read",
      "common": [
        {
          "title": "Computational Thinking",
          "methodSteps": ["Learn 탭 클릭", "Course 클릭", "Computational Thinking 클릭 후 해당 범위 학습하기"],
          "kind": "required",
          "lines": [
            "프로그래밍과 논리/수학",
            "논리와 증명/수와 표현(명제)"
          ],
          "links": [
            {
              "label": "SW Expert Academy",
              "url": "https://swexpertacademy.com/"
            }
          ]
        }
      ],
      "byType": {
        "major": [
          {
            "title": "Computer Science",
            "kind": "optional",
            "lines": [
              "네트워크 1강",
              "운영체제 1~4강"
            ],
            "links": [
              {
                "label": "네트워크 영상",
                "url": "https://youtu.be/Av9UFzl_wis"
              },
              {
                "label": "운영체제 영상",
                "url": "https://youtube.com/playlist?list=PLBrGAFAIyf5rby7QylRc6JxU5lzQ9c4tN&si=A8ZHraBXKdL8lmaF"
              }
            ]
          }
        ],
        "other": [
          {
            "title": "Computational Thinking 더 학습하기",
            "kind": "optional",
            "lines": [
              "집합과 조합론/기초수식",
              "재귀/동적 프로그래밍",
              "조합론/기초 알고리즘 프로그래밍 과제"
            ],
            "links": [
              {
                "label": "SW Expert Academy",
                "url": "https://swexpertacademy.com/"
              }
            ]
          }
        ]
      }
    },
    {
      "id": "languages",
      "title": "트랙별 기초 지식 이해",
      "hours": 13,
      "description": "Python 기초를 익힌 뒤, 합격 트랙에 해당하는 언어의 문법과 기본 개념을 학습해요.",
      "image": "code",
      "common": [
        {
          "title": "Python",
          "kind": "required",
          "lines": [
            "[점프 투 파이썬] 1. 파이썬이란 무엇인가? ~ 5-1.4 클래스 생성자",
            "전자책 또는 영상에서 해당 학습 범위를 살펴보세요."
          ],
          "links": [
            {
              "label": "점프 투 파이썬 전자책",
              "url": "https://wikidocs.net/book/1"
            },
            {
              "label": "파이썬 기초 영상",
              "url": "https://bit.ly/4bFdMkh"
            }
          ],
          "notice": "Python은 모든 트랙의 AI 교육과정에 필요한 기초 과목으로, 분반테스트 이후의 교육과정 및 평가에도 활용되므로 반드시 학습해 주시기 바랍니다."
        },
        {
          "title": "Java",
          "kind": "required",
          "lines": [
            "[생활코딩 Java 입문수업] 1. 언어 소개 ~ 11. 입력과 출력",
            "[생활코딩 Java 제어문] 1. Boolean ~ 5. 반복문과 배열"
          ],
          "links": [
            {
              "label": "생활코딩 Java 입문수업",
              "url": "https://opentutorials.org/course/3930"
            },
            {
              "key": "unit-java-control",
              "label": "생활코딩 Java 제어문",
              "url": "https://opentutorials.org/course/3975"
            }
          ]
        },
        {
          "title": "Python",
          "kind": "optional",
          "scopeGroups": [
            { "title": "심화", "range": "[점프 투 파이썬] 5-2. 모듈 ~ 5-7. 외부 라이브러리" },
            {
              "title": "기초 보충",
              "hint": "필수 콘텐츠가 어렵다면 ‘4시간 만에 끝내는 파이썬 기초’를 먼저 학습하는 것을 권장해요.",
              "range": "[4시간 만에 끝내는 파이썬 기초] #1(오리엔테이션) ~ #48(객체)"
            }
          ],
          "lines": [],
          "links": [
            {
              "label": "점프 투 파이썬 전자책",
              "url": "https://wikidocs.net/book/1"
            },
            {
              "label": "파이썬 기초 보충 전자책",
              "url": "https://wikidocs.net/book/1421"
            },
            {
              "label": "파이썬 기초 보충 영상",
              "url": "https://www.youtube.com/watch?v=c2mpe9Xcp0I&list=PLGPF8gvWLYyrkF85itdBHaOLSVbtdzBww&index=1"
            }
          ]
        },
        {
          "title": "Java",
          "kind": "optional",
          "scopeGroups": [
            { "title": "Java 심화: 메소드", "range": "[생활코딩 Java Method] 1. 이미 익숙한 메소드 ~ 5. 메소드의 활용" },
            { "title": "Java 심화: 객체지향", "range": "[생활코딩 Java 객체지향 프로그래밍] 1. 남의 클래스 & 남의 인스턴스 ~ 7. 클래스와 인스턴스의 활용" },
            { "title": "기초 보충", "hint": "필수학습 시 자유롭게 활용", "range": "[TCP 스쿨 > 코딩의 고수 > Java], [점프 투 자바]" }
          ],
          "lines": [],
          "links": [
            {
              "label": "생활코딩 Java Method",
              "url": "https://opentutorials.org/course/4024",
              "key": "java-method-4024"
            },
            {
              "label": "생활코딩 Java 객체지향",
              "url": "https://opentutorials.org/course/4074",
              "key": "java-oop-4074"
            },
            {
              "label": "TCP 스쿨 Java",
              "url": "https://tcpschool.com/java/intro"
            },
            {
              "label": "점프 투 자바 전자책",
              "url": "https://wikidocs.net/book/31"
            }
          ]
        }
      ],
      "byTrack": {
        "physical": [
          {
            "title": "C언어 기초 · TCP 스쿨",
            "kind": "required",
            "lines": [
              "1. C언어 시작 ~ 8. 포인터와 배열, 11. 구조체"
            ],
            "links": [
              {
                "label": "TCP 스쿨 C언어",
                "url": "http://www.tcpschool.com/c/intro"
              }
            ]
          },
          {
            "title": "C++ 기초 · TCP 스쿨",
            "kind": "required",
            "lines": [
              "1. C++ 시작 ~ 5. 배열과 포인터, 7. 구조체 ~ 8. 함수의 기본"
            ],
            "links": [
              {
                "label": "TCP 스쿨 C++",
                "url": "http://www.tcpschool.com/cpp/intro"
              }
            ]
          },
          {
            "title": "C·C++",
            "kind": "optional",
            "lines": [],
            "scopeGroups": [
              { "title": "C언어 심화", "range": "[TCP 스쿨 C언어] 9. 메모리의 관리 ~ 10. 문자와 문자열, 12. 입력과 출력 ~ 14. 컴파일" },
              { "title": "C++ 심화", "range": "[TCP 스쿨 C++] 6. 문자열, 9. C++함수 ~ 16. OOP 다형성, 21. 입력과 출력 ~ 22. 예외 처리" }
            ],
            "links": [
              {
                "label": "TCP 스쿨 C언어",
                "url": "http://www.tcpschool.com/c/intro"
              },
              {
                "label": "TCP 스쿨 C++",
                "url": "http://www.tcpschool.com/cpp/intro"
              }
            ]
          }
        ]
      }
    },
    {
      "id": "algorithms",
      "title": "알고리즘 유형별 사전학습",
      "hours": 5,
      "description": "기초 문법을 실제 문제에 적용해 보고, 유형별 문제 해결 방법을 익혀요.",
      "image": "code",
      "common": [
        {
          "title": "알고리즘 개념 이해 영상",
          "kind": "reference",
          "lines": [],
          "links": [
            {
              "label": "BFS 이해",
              "url": "https://youtu.be/CJiF-muKz30"
            },
            {
              "label": "DFS 이해",
              "url": "https://youtu.be/1vLqC1rItM8"
            },
            {
              "label": "완전탐색 이해",
              "url": "https://youtu.be/FLiNR37G6fY"
            },
            {
              "label": "백트래킹 이해 · 영상 1",
              "url": "https://youtu.be/99N5Iltrlgw"
            },
            {
              "label": "백트래킹 이해 · 영상 2",
              "url": "https://youtu.be/-ARJQv_aBE8"
            }
          ]
        }
      ],
      "byType": {
        "major": [
          {
            "title": "[난이도 중] D2 수준 문제",
            "kind": "required",
            "lines": [
              "D2 : 1959. [완전탐색] 두 개의 숫자열",
              "D2 : 1961. [문자열] 숫자 배열 회전",
              "D2 : 12712. [배열 제어] 파리퇴치3",
              "문제를 풀어보고, Solving Club에서 다른 교육생들과 풀이 방법과 나만의 학습 팁을 공유해 보세요!"
            ],
            "links": [
              {
                "label": "SW Expert Academy",
                "url": "https://swexpertacademy.com"
              }
            ]
          },
          {
            "title": "[난이도 상] D4 수준 문제",
            "kind": "optional",
            "lines": [
              "D4 : 1868. [완전탐색] 파핑파핑 지뢰찾기",
              "D4 : 4193. [DFS, BFS] 수영대회 결승전",
              "D4 : 1486. [백트래킹] 장훈이의 높은 선반",
              "문제를 풀어보고, Solving Club에서 다른 교육생들과 풀이 방법과 나만의 학습 팁을 공유해 보세요!"
            ],
            "links": [
              {
                "label": "SW Expert Academy",
                "url": "https://swexpertacademy.com"
              }
            ]
          }
        ],
        "other": [
          {
            "title": "[난이도 하] D1 수준 문제",
            "kind": "required",
            "lines": [
              "D1 : 1936. [논리제어] 1대1 가위바위보",
              "D1 : 2063. [정렬] 중간값 찾기",
              "D1 : 2058. [반복문] 자릿수 더하기",
              "문제를 풀어보고, Solving Club에서 다른 교육생들과 풀이 방법과 나만의 학습 팁을 공유해 보세요!"
            ],
            "links": [
              {
                "label": "SW Expert Academy",
                "url": "https://swexpertacademy.com"
              }
            ]
          },
          {
            "title": "[난이도 중] D2 수준 문제",
            "kind": "optional",
            "lines": [
              "D2 : 1959. [완전탐색] 두 개의 숫자열",
              "D2 : 1961. [문자열] 숫자 배열 회전",
              "D2 : 12712. [배열 제어] 파리퇴치3",
              "문제를 풀어보고, Solving Club에서 다른 교육생들과 풀이 방법과 나만의 학습 팁을 공유해 보세요!"
            ],
            "links": [
              {
                "label": "SW Expert Academy",
                "url": "https://swexpertacademy.com"
              }
            ]
          }
        ]
      }
    },
    {
      "id": "ai",
      "parts": [
        { "id": "trend", "title": "AI 트렌드", "description": "AI 기술의 흐름과 변화하는 개발자의 역할을 살펴봐요." },
        { "id": "practice", "title": "생성형 AI 활용", "description": "생성형 AI로 나만의 학습 정원을 만들고 개선해 봐요." },
        { "id": "math", "title": "AI 기초 수학", "description": "에듀트리에서 통계, 함수와 이산수학의 기초를 익혀요." }
      ],
      "title": "AI 기초 학습",
      "hours": 5,
      "description": "AI 기술의 흐름과 기초수학을 살펴보고, 생성형 AI로 나만의 학습 도구를 만들어 봐요.",
      "image": "read",
      "common": [
        {
          "part": "trend",
          "title": "인공지능 트렌드와 AI 시대의 고찰",
          "kind": "required",
          "lines": [
            "인공지능 트렌드, 컨텍스트 엔지니어링, 피지컬 AI, AI 시대의 개발자와 업무 프로세스, AI 문제 해결력을 다루는 자료를 확인하세요."
          ],
          "links": [
            {
              "topic": "인공지능 트렌드",
              "label": "[2027 AI·ICT 기술전망 컨퍼런스] 2027 AI·ICT 10대이슈",
              "url": "https://youtu.be/FsFKyPDbTCo?si=k79om-CNAYjzX1z4"
            },
            {
              "topic": "컨텍스트 엔지니어링",
              "label": "Context Engineering for AI Agents: 4 Failure Modes to Avoid",
              "url": "https://www.youtube.com/watch?v=BwXremQ-i6I"
            },
            {
              "topic": "Physical AI",
              "label": "전 세계가 주목하는 휴머노이드! ‘제조업 강국’ 한국의 승부수는? (feat. 한재권 교수) [취미는 과학/86화 확장판]",
              "url": "https://www.youtube.com/watch?v=79VpEZ2qQ8c"
            },
            {
              "topic": "AI 시대의 개발자",
              "label": "스탠포드에서 빅테크로 조용히 퍼지는 개발자 생존법, 대부분 모릅니다",
              "url": "https://www.youtube.com/watch?v=qEF-eUaTq0Y"
            },
            {
              "topic": "AI 시대의 업무 프로세스 설계",
              "label": "하버드에서 가르치는 AI Native 강의 18분 요약",
              "url": "https://www.youtube.com/watch?v=WvdLd87OO9o"
            },
            {
              "topic": "AI 문제 해결력",
              "label": "AI 시대, 기업이 찾는 상위 1% 인재는 무엇이 다를까?｜메타 시니어 엔지니어의 문제해결법 (feat. AX 인재전쟁)",
              "url": "https://www.youtube.com/watch?v=ViJxFYuVcfs&t=28s"
            }
          ]
        },
        {
          "part": "practice",
          "title": "나의 AI 학습 정원 만들기",
          "kind": "required",
          "targetScreenUrl": "assets/my-study-garden.jpeg",
          "lines": [
            "목표 화면에 맞게 실습 프롬프트의 빈칸 채우기",
            "완성한 프롬프트를 선택한 AI에 입력해 코드 생성하기",
            "코드를 메모장에 복사해 .html 파일로 저장하기",
            "크롬이나 엣지에서 파일 열기",
            "학습 기록 입력 → 저장 → 검색 기능 테스트하기",
            "불편한 점이나 추가할 기능을 1가지 이상 골라 AI로 개선하기"
          ],
          "review": [
            "직접 사용해 본 소감",
            "불편했던 점 또는 추가하고 싶었던 기능",
            "기능 개선을 위해 AI에 입력한 프롬프트",
            "개선 결과와 과정에서 겪은 시행착오",
            "바이브 코딩으로 새롭게 배운 점과 향후 활용 아이디어"
          ],
          "links": [
            {
              "label": "ChatGPT",
              "linkOnly": true,
              "url": "https://chatgpt.com/"
            },
            {
              "label": "Gemini",
              "linkOnly": true,
              "url": "https://gemini.google.com/?hl=ko"
            },
            {
              "label": "Claude",
              "linkOnly": true,
              "url": "https://claude.ai/"
            },
            {
              "label": "실습 프롬프트 받기 (TXT)",
              "download": "study-garden-prompt.txt",
              "linkOnly": true
            },
            {
              "label": "Solving Club에 후기 남기기",
              "url": "https://swexpertacademy.com"
            }
          ],
          "notice": "생성형 AI 실습에는 선택한 AI 서비스의 무료 계정이 필요해요."
        },
        {
          "unitKey": "unit-ai-math", "part": "math",
          "title": "AI 기초 수학",
          "url": "https://edu.codetree.ai/ssafy/invite/G2dVbTzzCH1ucIEupiMsLg",
          "guideUrl": "assets/ai-math-guide.pdf",
          "kind": "required",
          "lines": [
            "[통계] 1. 경우의 수와 확률 기초",
            "[함수/미적분] 1. 함수의 개념과 유형",
            "[이산수학] 1. 논리와 증명",
            "[이산수학] 2. 집합과 관계",
            "[이산수학] 3. 함수"
          ],
          "links": []
        },
        {
          "part": "trend",
          "title": "AI 시대의 전문성·경쟁력과 주요 용어",
          "kind": "optional",
          "lines": [
            "AI 시대의 전문성, AI 주요 용어, AI 시대의 경쟁력 관련 영상를 살펴보세요."
          ],
          "links": [
            {
              "topic": "AI 시대의 전문성",
              "label": "AI가 직업을 대체한다? 앞으로 살아남는 직장인의 생존 공식 (김난도 교수)",
              "url": "https://www.youtube.com/watch?v=wWMQFjw3rTQ"
            },
            {
              "topic": "AI 시대의 전문성",
              "label": "\"OO해줘\" 라고 명령하시면 안 됩니다 | 서울대 박현우 교수 | 샤로잡다 시즌2",
              "url": "https://youtu.be/jHbNYb6Eg_s?si=sh0plMac55OuPqiR"
            },
            {
              "topic": "AI 주요 용어 정리",
              "label": "모르면 따라가기 힘든 Ai 용어정리 12개 딱 한장으로 끝! (바이브코딩 지도 2부)",
              "url": "https://www.youtube.com/watch?v=N3st1ZrB_zc"
            },
            {
              "topic": "AI 시대의 경쟁력",
              "label": "스탠퍼드 교수가 6년간 실험하고 내린 결론: AI시대에도 배워야합니다",
              "url": "https://www.youtube.com/watch?v=_qYUwrJ_XHo"
            }
          ]
        },
        {
          "unitKey": "unit-ai-garden", "part": "practice",
          "title": "학습 정원 추가 커스터마이징",
          "kind": "optional",
          "lines": [
            "색상·폰트·이모지를 활용해 나만의 테마를 만들거나 기능을 더 다듬어 보세요."
          ],
          "links": []
        }
      ]
    }
  ]
};

// Preserve legacy progress IDs. c10 belonged to the retired Java overview.
{
  let index = 0;
  for (const stage of window.SSAFY_LEARNING.stages) {
    const groups = [stage.common, ...Object.values(stage.byType || {}), ...Object.values(stage.byTrack || {})];
    for (const items of groups)
      for (const item of items)
        for (const link of item.links) {
          if (index === 10) index++;
          link.key ??= "c" + index++;
        }
  }
}
