import api from "../lib/api";


export async function getMyCoupons() {
  const response = await api.get(
    "/coupons/my-coupons"
  );

  return response.data.data;
}


// RETURN / ASSIGN COUPON

export async function returnCoupon(
  coupon: string
) {
  try {
    const response = await api.patch(
      "/users/coupon",
      {
        coupon,
      }
    );

    return response.data;
  } catch (error) {
    console.error(
      "Failed to update coupon:",
      error
    );

    throw error;
  }
}