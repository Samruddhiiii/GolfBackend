import nodemailer from 'nodemailer';

/**
 * Simple Mail Service for the Golf Charity Platform.
 * In a real production app, you would use a service like Resend, SendGrid, or AWS SES.
 * For this assignment, we use a mock/console logger or Ethereal Email for testing.
 */

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.ethereal.email',
  port: parseInt(process.env.EMAIL_PORT || '587'),
  auth: {
    user: process.env.EMAIL_USER || '',
    pass: process.env.EMAIL_PASS || '',
  },
});

export const sendEmail = async (to: string, subject: string, html: string) => {
  try {
    // If no credentials provided, log the email to the console to simulate "sending"
    if (!process.env.EMAIL_USER) {
      console.log('-------------------------------------------');
      console.log('EMAILING TO:', to);
      console.log('SUBJECT:', subject);
      console.log('CONTENT:', html.replace(/<[^>]*>?/gm, ' ')); // Strip HTML for console logging
      console.log('-------------------------------------------');
      return;
    }

    const info = await transporter.sendMail({
      from: `"GolfImpact" <noreply@golfimpact.club>`,
      to,
      subject,
      html,
    });

    console.log('Message sent: %s', info.messageId);
  } catch (error) {
    console.error('Error sending email:', error);
  }
};

export const sendWelcomeEmail = async (name: string, email: string) => {
  const subject = 'Welcome to GolfImpact! 🏌️‍♂️';
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
      <h1 style="color: #10b981;">Welcome, ${name}!</h1>
      <p>Thank you for joining the Golf Charity Subscription Platform. We're excited to have you as part of our mission-driven community.</p>
      <p><b>Next steps:</b></p>
      <ul>
        <li>Choose a charity to support.</li>
        <li>Enter your latest 5 Stableford scores.</li>
        <li>Subscribe to participate in the monthly draw!</li>
      </ul>
      <p style="margin-top: 24px; color: #64748b; font-size: 14px;">Happy Golfing,<br>The GolfImpact Team</p>
    </div>
  `;
  await sendEmail(email, subject, html);
};

export const sendDrawResultEmail = async (email: string, month: number, year: number) => {
  const subject = `The Draw Results for ${month}/${year} are in! 🏆`;
  const html = `
     <div style="font-family: sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
      <h2>Results for ${month}/${year} Draw</h2>
      <p>The latest monthly draw has been published! Head over to your dashboard to see the winning numbers and if you have any unclaimed prizes.</p>
      <a href="${process.env.FRONTEND_URL}/dashboard" style="display: inline-block; background-color: #10b981; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin: 16px 0;">Go to Dashboard</a>
      <p style="color: #64748b; font-size: 14px;">Good luck!</p>
    </div>
  `;
  await sendEmail(email, subject, html);
};

export const sendWinnerAlertEmail = async (name: string, email: string, amount: number) => {
    const subject = `YOU WON! 🏆 £${amount.toFixed(2)} is waiting for you!`;
    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <h1 style="color: #f59e0b;">Congratulations, ${name}!</h1>
        <p>You have matched numbers in this month's draw and have won <b>£${amount.toFixed(2)}</b>.</p>
        <p>To claim your prize, please log in and upload a screenshot of your score verification through the "Winnings" tab in your dashboard.</p>
        <a href="${process.env.FRONTEND_URL}/winnings" style="display: inline-block; background-color: #f59e0b; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin: 16px 0;">Claim My Prize</a>
        <p style="color: #64748b; font-size: 14px;">Well played!</p>
      </div>
    `;
    await sendEmail(email, subject, html);
};

export const sendVerificationStatusEmail = async (name: string, email: string, status: string, notes?: string) => {
    const subject = `Your Prize Verification Status: ${status} 🏆`;
    const statusMsg = status === 'APPROVED' ? 'Your proof has been approved! We are now processing your payout.' :
                      status === 'PAID' ? 'Your payout has been completed! 🎊' :
                      'Your proof was rejected. Please review the admin notes and try again.';
    
    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <h2>Status Update: ${status}</h2>
        <p>Hello ${name},</p>
        <p>${statusMsg}</p>
        ${notes ? `<p style="background: #f8fafc; padding: 12px; border-radius: 8px;"><b>Admin Notes:</b> ${notes}</p>` : ''}
        <a href="${process.env.FRONTEND_URL}/dashboard" style="display: inline-block; background-color: #10b981; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin: 16px 0;">Go to Dashboard</a>
      </div>
    `;
    await sendEmail(email, subject, html);
};
