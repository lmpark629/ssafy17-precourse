const poseAlt = {
  angry: "화가 난 쌓피",
  code: "노트북으로 코딩하는 쌓피",
  coffee: "음료를 마시는 쌓피",
  tears: "눈물을 흘리는 쌓피",
  meal: "식사하는 쌓피",
  hero: "SSAFY 팻말을 든 쌓피",
  journey: "가방을 메고 길을 나서는 쌓피",
  excited: "두 손을 모으고 기대하는 쌓피",
  read: "책을 읽는 쌓피",
  notice: "느낌표로 알려주는 쌓피",
  welcome: "손을 흔들며 반기는 쌓피",
  victory: "윙크하며 브이를 그리는 쌓피",
  party: "폭죽으로 축하하는 쌓피",
  cheer: "응원 도구를 든 쌓피",
  finish: "완료 깃발을 든 쌓피",
  question: "물음표를 띄운 쌓피",
  stars: "눈을 반짝이는 쌓피",
  tired: "잠시 쉬는 쌓피",
  graduate: "학사모를 쓴 쌓피",
  idea: "전구를 든 쌓피",
  jump: "기뻐서 뛰어오르는 쌓피",
  heart: "하트를 든 쌓피",
  puzzled: "고민하는 쌓피",
  best: "엄지를 치켜든 쌓피",
};
function pose(img, name) {
  if (!img || !Object.hasOwn(poseAlt, name)) return;
  img.hidden = false;
  img.alt = poseAlt[name];
  img.src = "assets/" + name + ".png";
}
const $ = (s) => document.querySelector(s);
async function api(url, body, download = false) {
  const res = await fetch(
    url,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Study": "1" },
          body: JSON.stringify(body),
          keepalive: url === "/learn",
        }
      : {},
  );
  if (url === "/login") {
    if (
      !res.headers.get("content-type")?.includes("application/json") &&
      res.status !== 429
    )
      throw Error(
        "로그인 서버가 연결되지 않았습니다. 운영자에게 배포 설정 확인을 요청해 주세요.",
      );
    if (res.status === 401) {
      const details = {
        otp: "인증 앱의 현재 6자리 번호를 입력하세요.",
        replay: "이미 사용한 인증번호입니다. 다음 번호로 다시 시도하세요.",
        inactive:
          "이 계정은 아직 사용할 수 없어요. 운영자에게 배정과 활성화 상태를 확인해 주세요.",
        period: "교육생 로그인 기간은 2026.12.23~2027.01.17(한국 시간)입니다.",
        expired:
          "임시 비밀번호가 만료되었습니다. 운영자에게 초기화를 요청하세요.",
      };
      const { reason } = await res.json();
      throw Error(
        details[reason] || "아이디 또는 비밀번호가 일치하지 않습니다.",
      );
    }
  }
  if (!res.ok) {
    if (res.status === 401 && url !== "/login") location.replace("/");
    throw Error(
      {
        401: "로그인 정보, 계정 활성화 상태와 운영 기간을 확인하세요.",
        403: "권한 또는 현재 비밀번호를 확인하세요.",
        409: "현재 상태와 요청이 일치하지 않습니다. 새로고침하세요.",
        429: "시도가 많습니다. 잠시 후 다시 시도하세요.",
      }[res.status] || "입력값과 계정 상태를 확인해 주세요.",
    );
  }
  if (download) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await res.blob());
    a.download = decodeURIComponent(
      res.headers.get("content-disposition").split("UTF-8''").pop(),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    return;
  }
  return res.json();
}
window.addEventListener("unhandledrejection", (e) => alert(e.reason.message));
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
document.addEventListener(
  "error",
  (e) => {
    if (e.target.tagName === "IMG") e.target.hidden = true;
  },
  true,
);
if ($("#logout"))
  $("#logout").onclick = async () => {
    await api("/logout", {});
    location.replace("/");
  };
if ($(".login-form") && location.protocol === "file:") {
  $("#login-title").textContent = "사전학습 미리보기";
  $(".login-form").outerHTML =
    '<a class="button login-submit" href="main.html">로드맵 열기 →</a>';
  $(".login-home").href = "main.html";
  $(".login-note").textContent =
    "계정 로그인과 학습 기록 저장은 서버에서만 이용할 수 있어요.";
} else if ($(".login-form")) {
  const admin = /^\/admin\/?$/.test(location.pathname);
  const form = $(".login-form"),
    idField = $("#sample-id"),
    otpField = $("#otp input"),
    loginButton = $(".login-submit");
  $(".login-home").href = admin ? "/" : "/admin";
  $(".login-home").textContent = admin ? "교육생 로그인" : "관리자 로그인";
  const syncOtp = () => {
    const visible = admin || idField.value.trim() === "ssafy17_admin";
    $("#otp").hidden = !visible;
    otpField.required = visible;
    if (!visible) otpField.value = "";
  };
  idField.addEventListener("input", syncOtp);
  syncOtp();
  let available = false;
  loginButton.disabled = true;
  fetch("/auth-info", { cache: "no-store" })
    .then(async (r) => {
      if (!r.ok) throw Error();
      const info = await r.json();
      if (!info.mode) throw Error();
      available = true;
      loginButton.disabled = false;
      if (info.mode === "demo")
        $(".login-note").textContent =
          "데모 서버입니다. 기존 발급 계정을 사용하려면 발급 계정 서버를 실행하세요.";
      else if (admin)
        $(".login-note").textContent =
          "등록한 인증 앱에서 현재 6자리 번호를 확인하세요.";
      else if (!info.open)
        $(".login-note").textContent =
          "교육생 로그인은 2026년 12월 23일(한국 시간)부터 가능합니다.";
    })
    .catch(() => {
      $(".login-note").textContent =
        "로그인 서버가 연결되지 않았습니다. 운영자에게 배포 설정 확인을 요청해 주세요.";
    });
  if (admin) {
    pose($(".login-character"), "code");
    $("#login-title").textContent = "운영자 로그인";
    $("#otp").hidden = false;
    $("#otp input").required = true;
  }
  $(".login-form").onsubmit = async (e) => {
    e.preventDefault();
    if (!available || loginButton.disabled) return;
    syncOtp();
    if (!form.reportValidity()) return;
    loginButton.disabled = true;
    try {
      const res = await api(
        "/login",
        Object.fromEntries(new FormData(e.target)),
      );
      location.replace(
        res.admin || (await api("/me")).state !== "변경"
          ? "/panel"
          : "/main.html#start",
      );
    } catch (err) {
      pose(
        $(".login-character"),
        err instanceof TypeError ? "tears" : "puzzled",
      );
      $(".login-note").textContent =
        err instanceof TypeError
          ? "연결이 끊겼어요. 네트워크를 확인한 후 다시 시도해 주세요."
          : err.message;
      otpField.value = "";
      loginButton.disabled = false;
    }
  };
}
