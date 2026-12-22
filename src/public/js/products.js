console.log("Products frontend javascript file");

$(function () {
  $("#process-btn").on("click", () => {
    $(".product-form").slideToggle(500);
    $("#process-btn").css("display", "none");
  });

  $("#cancel-btn").on("click", () => {
    $(".product-form").slideToggle(100);
    $("#process-btn").css("display", "");
    $(".product-form")[0].reset();
    $(".upload-img-box img").removeAttr("src");
  });

  // Inline edit: product price / amount
  $(".inline-edit").on("focus", function () {
    $(this).data("prev", $(this).val());
  });

  $(".inline-edit").on("keydown", function (e) {
    if (e.key === "Enter") $(this).blur();
    if (e.key === "Escape") $(this).val($(this).data("prev")).blur();
  });

  $(".inline-edit").on("change", async function () {
    const $input = $(this);
    const id = $input.data("id");
    const field = $input.data("field");
    const value = Number($input.val());
    const prev = $input.data("prev");

    $input.removeClass("is-saved is-error");

    const isCount = field === "productLeftCount";
    if (
      $input.val() === "" ||
      !Number.isFinite(value) ||
      value < 0 ||
      (isCount && !Number.isInteger(value))
    ) {
      alert(isCount ? "Amount must be a whole number, 0 or more." : "Price must be a number, 0 or more.");
      $input.val(prev).addClass("is-error");
      return;
    }

    try {
      const response = await axios.post(`/admin/product/${id}`, { [field]: value });
      if (response.data && response.data.data) {
        $input.data("prev", value).addClass("is-saved");
        setTimeout(() => $input.removeClass("is-saved"), 1200);
      } else throw new Error("Update failed");
    } catch (err) {
      console.error(err);
      alert("Product update failed!");
      $input.val(prev).addClass("is-error");
    }
  });

  $(".new-product-status").on("change", async function (e) {
    const id = e.target.id;
    const productStatus = $(`#${id}.new-product-status`).val();

    // Recolor the status pill
    $(this)
      .removeClass("is-active is-paused is-process is-deleted")
      .addClass(`is-${productStatus.toLowerCase()}`);

    try {
      const response = await axios.post(`/admin/product/${id}`, {
        productStatus: productStatus,
      });
      const result = response.data;
      if (result.data) {
        console.log("Product status updated successfully");
        $(".new-product-status").blur();
      } else alert("Product update failed!");
    } catch (err) {
      console.error(err);
      alert("Product update failed!");
    }
  });
});

function validateForm() {
  const productName = $(".product-name").val();
  const productPrice = $(".product-price").val();
  const productLeftCount = $(".product-left-count").val();
  const productCategory = $(".product-category").val();
  const productStatus = $(".product-status").val();
  const productDesc = $(".product-desc").val();

  if (
    !productName ||
    !productPrice ||
    !productLeftCount ||
    !productCategory ||
    !productStatus ||
    !productDesc
  ) {
    alert("Please fill in all required fields.");
    return false;
  }

  if (!$(".image-one").get(0).files[0]) {
    alert("Please upload at least one product image.");
    return false;
  }
  return true;
}

function previewFileHandler(input, imageNumber) {
  const file = input.files[0];
  if (!file) return;

  const validImageType = ["image/jpeg", "image/png", "image/jpg"];
  if (!validImageType.includes(file["type"])) {
    alert("Please upload a valid image file (JPEG, PNG, JPG).");
    input.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = function () {
    $(`#image-section-${imageNumber}`).attr("src", reader.result);
  };
  reader.readAsDataURL(file);
}
