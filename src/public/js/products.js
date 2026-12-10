console.log("Products frontend javascript file");

$(function () {
  $("#process-btn").on("click", () => {
    $(".product-form").slideToggle(500);
    $("#process-btn").css("display", "none");
  });

  $("#cancel-btn").on("click", () => {
    $(".product-form").slideToggle(100);
    $("#process-btn").css("display", "flex");
    $(".product-form")[0].reset();
    $(".upload-img-box img").attr("src", "/img/upload.svg");
  });

  $(".new-product-status").on("change", async function (e) {
    const id = e.target.id;
    const productStatus = $(`#${id}.new-product-status`).val();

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
