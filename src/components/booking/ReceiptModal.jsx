import React from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Badge from '../common/Badge';
import { Printer, Download, CheckCircle2, Building2, ShieldCheck } from 'lucide-react';

export default function ReceiptModal() {
  const { activeModal, closeModal, modalData, users, kostList } = useApp();

  if (activeModal !== 'receipt' || !modalData) return null;

  const trx = modalData.transaction;
  const tenant = users.find((u) => u.id === trx.tenantId);
  const kos = kostList.find((k) => k.id === trx.kosId);

  const handlePrint = () => {
    window.open(trx.receiptUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <Modal
      isOpen={activeModal === 'receipt'}
      onClose={closeModal}
      title="Kuitansi Digital Pembayaran Sewa"
      subtitle="Bukti penerimaan pembayaran yang tercatat pada server"
      maxWidth="max-w-[560px]"
    >
      <div id="printable-receipt" className="space-y-4 p-4 bg-white rounded-[12px] border border-[#E4E4E7]">
        {/* Receipt Header */}
        <div className="flex items-start justify-between pb-4 border-b border-[#E4E4E7]">
          <div className="flex items-center gap-3">
            <Building2 className="w-7 h-7 text-[#0F766E]" />
            <div>
              <div className="text-[17px] font-black text-[#18181B] tracking-tight">
                PAPIKOS TANJUNGPINANG
              </div>
              <div className="text-[11px] text-[#3F3F46]">
                Marketplace Kost Tepercaya Kepulauan Riau
              </div>
            </div>
          </div>
          <div className="text-right">
            <Badge color="success" variant="solid" icon={CheckCircle2}>
              LUNAS
            </Badge>
            <div className="text-[11px] text-[#3F3F46] mt-1">
              {new Date(trx.paidAt || Date.now()).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </div>
          </div>
        </div>

        {/* Invoice Metadata */}
        <div className="grid grid-cols-2 gap-3 text-[13px] py-1">
          <div>
            <div className="text-[#3F3F46]">Nomor Transaksi / Invoice:</div>
            <div className="font-mono font-bold text-[#18181B]">{trx.invoiceNumber}</div>
          </div>
          <div>
            <div className="text-[#3F3F46]">Metode Pembayaran:</div>
            <div className="font-medium text-[#18181B]">{trx.paymentMethod}</div>
          </div>
          <div>
            <div className="text-[#3F3F46]">Nama Penyewa:</div>
            <div className="font-medium text-[#18181B] flex items-center gap-1">
              <span>{tenant?.name || 'Penyewa Terdaftar'}</span>
              <ShieldCheck className="w-3.5 h-3.5 text-[#166534]" />
            </div>
            <div className="text-[11px] text-[#3F3F46]">NIK: {tenant?.nik}</div>
          </div>
          <div>
            <div className="text-[#3F3F46]">Unit Properti Kos:</div>
            <div className="font-medium text-[#18181B]">{kos?.name || 'Kos Tanjungpinang'}</div>
            <div className="text-[11px] text-[#3F3F46]">{kos?.district}</div>
          </div>
        </div>

        {/* Breakdown Items Table */}
        <div className="border border-[#E4E4E7] rounded-[8px] overflow-hidden">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#F4F4F5] text-[#3F3F46] text-[12px] font-semibold">
              <tr>
                <th className="p-3">Deskripsi Tagihan</th>
                <th className="p-3 text-right">Jumlah (Rp)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4E7]">
              <tr>
                <td className="p-3 text-[#18181B]">
                  Sewa Kamar ({trx.monthPeriod || 'Bulan Pertama'})
                </td>
                <td className="p-3 text-right font-medium text-[#18181B]">
                  Rp {trx.subtotalRent.toLocaleString('id-ID')}
                </td>
              </tr>
              {trx.depositAmount > 0 && (
                <tr>
                  <td className="p-3 text-[#18181B]">
                    Uang Jaminan / Deposit Sewa (Dapat Dikembalikan)
                  </td>
                  <td className="p-3 text-right font-medium text-[#18181B]">
                    Rp {trx.depositAmount.toLocaleString('id-ID')}
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="bg-[#FAFAFA] border-t border-[#E4E4E7]">
              <tr>
                <td className="p-3 font-bold text-[#18181B]">Total Dibayar</td>
                <td className="p-3 text-right font-bold text-[16px] text-[#0F766E]">
                  Rp {trx.totalAmount.toLocaleString('id-ID')}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Rincian Komisi Marketplace (FR-31 & NFR-29) */}
        <div className="p-3 bg-[#F0FDFA] rounded-[8px] text-[12px] text-[#0F766E] flex justify-between items-center">
          <span>Komisi platform sesuai transaksi:</span>
          <span className="font-mono font-semibold">
            Rp {(trx.platformFee || 0).toLocaleString('id-ID')}
          </span>
        </div>

        <p className="text-[11px] text-[#3F3F46] text-center italic">
          Kuitansi mencatat penerimaan pembayaran. Deposit dan pencairan dana pemilik merupakan pencatatan terpisah.
        </p>
      </div>

      {/* Modal Actions */}
      <div className="pt-2 flex justify-end gap-2">
        <Button variant="secondary" onClick={handlePrint} icon={Printer}>
          Cetak Kuitansi
        </Button>
        <Button variant="primary" onClick={closeModal}>
          Selesai
        </Button>
      </div>
    </Modal>
  );
}
