import Stripe from "stripe";

export async function onRequestPost(context) {
  try {
    const secretKey = context.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      return Response.json({ error: "Stripe secret key is not configured." }, { status: 500 });
    }

    const stripe = new Stripe(secretKey);
    const body = await context.request.json();

    const amount = Number(body.amount || 0);
    if (!Number.isFinite(amount) || amount < 100) {
      return Response.json({ error: "Invalid payment amount." }, { status: 400 });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: "usd",
      automatic_payment_methods: { enabled: true },
      metadata: {
        packageId: body.packageId || "",
        packageName: body.packageName || "",
        locationId: body.locationId || "",
        locationName: body.locationName || "",
        lessonDate: body.lessonDate || "",
        lessonTime: body.lessonTime || "",
      },
      description: `${body.packageName || "Surf lesson"} — ${body.locationName || "San Diego"} — ${body.lessonDate || ""} ${body.lessonTime || ""}`.trim(),
    });

    return Response.json({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    console.error("create-payment-intent failed", error);
    return Response.json({ error: "Could not start secure checkout. Please try again." }, { status: 500 });
  }
}
