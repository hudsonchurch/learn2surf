export async function onRequestGet(context) {
  const publishableKey = context.env.VITE_STRIPE_PUBLISHABLE_KEY || context.env.STRIPE_PUBLISHABLE_KEY;

  if (!publishableKey) {
    return Response.json({ error: "Stripe publishable key is not configured." }, { status: 500 });
  }

  return Response.json({ publishableKey });
}
