const fs = require('fs');
const path = require('path');

// Generate valid, well-formed minimalist PDF 1.4 specification
function createPatentPDF(outputPath) {
  const content = `BT
/F1 18 Tf
50 750 Td
(UNITED STATES PATENT & TRADEMARK APPLICATION) Tj
/F1 12 Tf
0 -30 Td
(Patent Application Serial: PAT-001-AI-CROP) Tj
0 -20 Td
(Filing Date: November 4, 2026) Tj
0 -20 Td
(Title: AI-Based Crop Disease Detection & Micro-Dispensing System) Tj
0 -20 Td
(Inventor: Dr. Abhijit Sengupta | Blockchain Token ID #1) Tj
0 -35 Td
/F1 14 Tf
(ABSTRACT & SYSTEM SPECIFICATION) Tj
/F1 10 Tf
0 -20 Td
(This invention specifies a convolutional neural network architecture) Tj
0 -15 Td
(fine-tuned for high-resolution hyperspectral agricultural imagery.) Tj
0 -15 Td
(The system classifies early foliar rusts, powdery mildew, and blight) Tj
0 -15 Td
(in vegetative field crops with 99.4% precision under varying sunlight.) Tj
0 -30 Td
/F1 14 Tf
(STATUTORY CLAIMS) Tj
/F1 10 Tf
0 -20 Td
(Claim 1: An autonomous aerial crop inspection drone with dual spectral sensors.) Tj
0 -15 Td
(Claim 2: Real-time edge inference classifying foliar blight within 12 milliseconds.) Tj
0 -15 Td
(Claim 3: Micro-solenoid pesticide dispensing matching coordinates of foliar lesions.) Tj
0 -15 Td
(Claim 4: Decentralized smart contract assigning perpetual 8% secondary resale royalty.) Tj
0 -40 Td
(Status: Cryptographically Hashed & Pinned to IPFS Protocol) Tj
ET`;

  const streamLength = content.length;

  const pdf = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length ${streamLength} >>
stream
${content}
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000224 00000 n 
0000000295 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
368
%%EOF`;

  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(outputPath, pdf);
  console.log('✅ Generated sample patent PDF at:', outputPath);
}

const target = path.join(__dirname, '..', 'demo_materials', 'PAT-001_Patent_Specification.pdf');
createPatentPDF(target);

