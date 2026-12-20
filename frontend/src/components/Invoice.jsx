import React, { useRef, useEffect, useState } from "react";
import { useReactToPrint } from "react-to-print";
import axiosInstance from "../utils/axiosInstance";

const Invoice = ({ student, membership, transaction, onClose }) => {
  const componentRef = useRef();
  const [content, setContent] = useState({ libraryName: "Study Space" });

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const res = await axiosInstance.get("/content");
        console.log("API Content Response:", res.data); // Debug log
        const contentData = res.data.data || res.data;
        if (contentData) {
          setContent(contentData);
        }
      } catch (err) {
        console.error("Failed to load library name");
      }
    };
    fetchContent();
  }, []);

  const handlePrint = useReactToPrint({
    content: () => componentRef.current,
  });

  const shareOnWhatsApp = () => {
    const text = `*${content.libraryName} Invoice*\n\nReceipt: ${transaction.receiptNumber}\nStudent: ${student.userId.firstName} ${student.userId.lastName}\nAmount: ₹${transaction.amount}\nDate: ${new Date(transaction.createdAt).toLocaleDateString()}\n\nThank you for choosing ${content.libraryName}!`;
    window.open(`https://wa.me/${student.userId.phone}?text=${encodeURIComponent(text)}`, "_blank");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-2xl">
        <div ref={componentRef} className="p-8 border border-gray-200">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-3xl font-bold text-primary">{content.libraryName}</h1>
              <p className="text-gray-500">{content.tagline || "Library & Study Space Management"}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-gray-700">Receipt: {transaction.receiptNumber}</p>
              <p className="text-sm text-gray-500">Date: {new Date(transaction.createdAt).toLocaleDateString()}</p>
            </div>
          </div>

          <div className="mb-8 grid grid-cols-2 gap-4">
            <div>
              <h2 className="text-lg font-semibold border-b pb-2 mb-2">Student Details</h2>
              <p><strong>Name:</strong> {student.userId.firstName} {student.userId.lastName}</p>
              <p><strong>Phone:</strong> {student.userId.phone}</p>
            </div>
            {membership && (
              <div>
                <h2 className="text-lg font-semibold border-b pb-2 mb-2">Membership</h2>
                <p><strong>Valid Till:</strong> {new Date(membership.expiryDate).toLocaleDateString()}</p>
              </div>
            )}
          </div>

          <table className="w-full mb-8">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 text-left">Description</th>
                <th className="p-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-2 border-b">Membership Fee</td>
                <td className="p-2 text-right border-b">₹{transaction.amount}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td className="p-2 font-bold">Total Paid</td>
                <td className="p-2 text-right font-bold text-primary">₹{transaction.amount}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-6 flex justify-end gap-3 print:hidden">
          <button onClick={onClose} className="px-4 py-2 border rounded text-gray-600">Close</button>
          <button onClick={handlePrint} className="px-4 py-2 bg-blue-600 text-white rounded">🖨️ Print</button>
          <button onClick={shareOnWhatsApp} className="px-4 py-2 bg-green-600 text-white rounded">📲 WhatsApp</button>
        </div>
      </div>
    </div>
  );
};

export default Invoice;
