console.log("Signup frontend javascript file");

$(function () {
  const fileTarget = $(".file-box .upload-hidden");

  fileTarget.on("change", function () {
    const uploadFile = $(this)[0].files[0];
    if (!uploadFile) return;

    const validImageType = ["image/jpg", "image/jpeg", "image/png"];
    if (!validImageType.includes(uploadFile["type"])) {
      alert("Please enter only jpg, jpeg, and png!");
      $(this).val("");
      $(this).siblings(".upload-name").val("Choose image");
      return;
    }

    $(".upload-img-frame")
      .attr("src", URL.createObjectURL(uploadFile))
      .addClass("success");
    $(this).siblings(".upload-name").val(uploadFile.name);
  });
});

function validateSignupForm() {
  const memberNick = $(".member-nick").val();
  const memberPhone = $(".member-phone").val();
  const memberPassword = $(".member-password").val();
  const confirmPassword = $(".confirm-password").val();

  if (
    memberNick === "" ||
    memberPhone === "" ||
    memberPassword === "" ||
    confirmPassword === ""
  ) {
    alert("Please enter all required inputs!");
    return false;
  }

  if (memberPassword !== confirmPassword) {
    alert("Password differs, pls check");
    return false;
  }

  const memberImage = $(".member-image").get(0).files[0];
  if (!memberImage) {
    alert("Please insert shop image");
    return false;
  }
  return true;
}

// Password match check

const password = document.querySelector(".member-password");
const confirmPassword = document.querySelector(".confirm-password");
const message = document.querySelector(".password-message");

const checkPassword = () => {
    if (!confirmPassword.value) {
        message.textContent = "";
        message.className = "password-message";
        return;
    }

    if (password.value === confirmPassword.value) {
        message.textContent = "✓ Passwords match!";
        message.className = "password-message correct";
    } else {
        message.textContent = "✕ Passwords do not match!";
        message.className = "password-message wrong";
    }
};

password.addEventListener("input", checkPassword);
confirmPassword.addEventListener("input", checkPassword);