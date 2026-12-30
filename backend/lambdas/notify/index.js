const AWS = require("aws-sdk");

const ses = new AWS.SES({
  endpoint: process.env.AWS_ENDPOINT || "http://localstack:4566",
  region: process.env.AWS_REGION || "us-east-1",
});

const FROM_EMAIL = process.env.SES_FROM || "noreply@cloudfiles.local";

exports.handler = async (event) => {
  const results = [];

  for (const record of event.Records || []) {
    try {
      const message = JSON.parse(record.body);
      const { eventType } = message;

      let emailParams;

      if (eventType === "FILE_UPLOADED") {
        emailParams = buildUploadEmail(message);
      } else if (eventType === "FILE_SHARED") {
        emailParams = buildShareEmail(message);
      } else {
        console.log("Unknown event type:", eventType);
        continue;
      }

      await ses.sendEmail(emailParams).promise();
      console.log(`Email sent for event: ${eventType}`);
      results.push({ status: "sent", eventType });
    } catch (err) {
      console.error("Notify Lambda error for record:", err);
      results.push({ status: "failed", error: err.message });
    }
  }

  return { results };
};

function buildUploadEmail({ userEmail, fileName, fileSize, timestamp }) {
  const fileSizeKB = fileSize ? (fileSize / 1024).toFixed(2) + " KB" : "Unknown";
  return {
    Source: FROM_EMAIL,
    Destination: { ToAddresses: [userEmail] },
    Message: {
      Subject: { Data: "✅ File Upload Successful – Cloud Files" },
      Body: {
        Html: {
          Data: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
              <h2 style="color: #2563eb;">File Upload Successful</h2>
              <p>Your file has been uploaded successfully to Cloud Files.</p>
              <table style="width:100%; border-collapse:collapse; margin-top:16px;">
                <tr><td style="padding:8px; background:#f3f4f6; font-weight:bold;">File Name</td><td style="padding:8px;">${fileName}</td></tr>
                <tr><td style="padding:8px; background:#f3f4f6; font-weight:bold;">File Size</td><td style="padding:8px;">${fileSizeKB}</td></tr>
                <tr><td style="padding:8px; background:#f3f4f6; font-weight:bold;">Uploaded At</td><td style="padding:8px;">${new Date(timestamp).toLocaleString()}</td></tr>
              </table>
              <p style="margin-top:24px; color:#6b7280;">You can view and manage your files in the Cloud Files dashboard.</p>
            </div>
          `,
        },
        Text: {
          Data: `File Upload Successful\n\nFile: ${fileName}\nSize: ${fileSizeKB}\nUploaded: ${timestamp}`,
        },
      },
    },
  };
}

function buildShareEmail({ recipientEmail, senderEmail, fileName, shareUrl, expiresAt }) {
  return {
    Source: FROM_EMAIL,
    Destination: { ToAddresses: [recipientEmail] },
    Message: {
      Subject: { Data: `📂 ${senderEmail || "Someone"} shared a file with you – Cloud Files` },
      Body: {
        Html: {
          Data: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
              <h2 style="color: #2563eb;">A File Has Been Shared With You</h2>
              <p><strong>${senderEmail || "A user"}</strong> shared the file <strong>${fileName}</strong> with you.</p>
              <div style="margin: 24px 0; text-align:center;">
                <a href="${shareUrl}" 
                   style="background:#2563eb; color:white; padding:12px 24px; border-radius:6px; text-decoration:none; font-size:16px;">
                  Download File
                </a>
              </div>
              <p style="color:#6b7280; font-size:14px;">This link expires on ${new Date(expiresAt).toLocaleString()}.</p>
              <p style="color:#6b7280; font-size:12px;">If you did not expect this file, you can safely ignore this email.</p>
            </div>
          `,
        },
        Text: {
          Data: `${senderEmail || "A user"} shared "${fileName}" with you.\n\nDownload: ${shareUrl}\n\nExpires: ${expiresAt}`,
        },
      },
    },
  };
}
