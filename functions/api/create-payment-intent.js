import Stripe from "stripe";
import { isBookableSlot } from "../../shared/booking-dates.js";
import { quoteLesson } from "../../shared/lesson-pricing.js";

export async function onRequestPost(context) {
  try {
    const secretKey = context.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      return Response.json({ error: "Stripe secret key is not configured." }, { status: 500 });
    }

    const stripe = new Stripe(secretKey);
    const body = await context.request.json();
    const lessonDate = typeof body.lessonDate === "string" ? body.lessonDate : "";
    const lessonTime = typeof body.lessonTime === "string" ? body.lessonTime : "";
    const quote = quoteLesson({
      packageId: body.packageId,
      surferCount: body.surferCount,
      addOnIds: body.addOns,
    });

    if (!quote.ok) {
      return Response.json({ error: quote.error }, { status: 400 });
    }

    if (!isBookableSlot({ lessonDate, lessonTime })) {
      return Response.json({ error: "That date and time have already passed. Choose a future lesson." }, { status: 400 });
    }

    const surferLabel = quote.surferCount === 1 ? "surfer" : "surfers";
    const paymentIntent = await stripe.paymentIntents.create({
      amount: quote.amount,
      currency: "usd",
      automatic_payment_methods: { enabled: true },
      metadata: {
        packageId: quote.packageId,
        packageName: quote.packageName,
        locationId: body.locationId || "",
        locationName: body.locationName || "",
        lessonDate,
        lessonTime,
        surferCount: String(quote.surferCount),
        quantity: String(quote.surferCount),
        unitAmount: String(quote.unitAmount),
        lessonAmount: String(quote.lessonAmount),
        addOnAmount: String(quote.addOnAmount),
      },
      description: `${quote.packageName} × ${quote.surferCount} ${surferLabel} — ${body.locationName || "San Diego"} — ${lessonDate} ${lessonTime}`.trim(),
    });

    return Response.json({
      clientSecret: paymentIntent.client_secret,
      amount: quote.amount,
      quantity: quote.surferCount,
    });
  } catch (error) {
    console.error("create-payment-intent failed", error);
    return Response.json({ error: "Could not start secure checkout. Please try again." }, { status: 500 });
  }
}
