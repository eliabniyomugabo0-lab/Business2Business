import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, TextInput, Platform, ActivityIndicator } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { api } from '../api/client';
import { unitPriceForQty } from '../api/pricing';
import { useCart } from '../store/cart';
import { log } from '../utils/logger';
import { C, Radius, Shadows, Spacing } from '../theme';

type CameraModule = typeof import('expo-camera');

function ManualEntryModal({
  visible, sku, setSku, onClose, onLookup,
}: {
  visible: boolean; sku: string; setSku: (v: string) => void;
  onClose: () => void; onLookup: (sku: string) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.modalBg}>
        <View style={s.modalCard}>
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>Manual SKU Lookup</Text>
            <Pressable onPress={onClose}>
              <Feather name="x" size={20} color={C.muted} />
            </Pressable>
          </View>

          <Text style={s.modalSub}>Enter the exact product SKU code from the packing slip or crate label.</Text>

          <TextInput
            style={s.skuInput}
            value={sku}
            onChangeText={setSku}
            placeholder="e.g. MAIZE-50KG"
            autoCapitalize="characters"
            placeholderTextColor={C.textMuted}
          />

          <Pressable
            style={s.lookupBtn}
            onPress={() => {
              if (sku.trim()) onLookup(sku.trim());
            }}
          >
            <Text style={s.lookupBtnText}>Lookup & Add to Cart</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function ScanCameraView({
  navigation, CameraView, useCameraPermissions,
}: {
  navigation: any; CameraView: CameraModule['CameraView'];
  useCameraPermissions: CameraModule['useCameraPermissions'];
}) {
  const [permission, request] = useCameraPermissions();
  const [status, setStatus] = useState('Align barcode or QR within frame');
  const [locked, setLocked] = useState(false);
  const [torch, setTorch] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualSku, setManualSku] = useState('');
  const add = useCart((s) => s.add);

  if (!permission) {
    return (
      <View style={s.center}>
        <Text style={s.permText}>Initializing camera subsystem…</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={s.center}>
        <View style={s.cameraIconWrap}>
          <Feather name="camera" size={38} color={C.primary} />
        </View>
        <Text style={s.permTitle}>Camera Permission Required</Text>
        <Text style={s.permSub}>
          TradeHub requires camera access to scan warehouse SKUs, master carton barcodes, and pallet QR codes.
        </Text>
        <Pressable style={s.grantBtn} onPress={request}>
          <Text style={s.grantBtnText}>Grant Camera Access</Text>
        </Pressable>
      </View>
    );
  }

  const handleLookup = async (sku: string) => {
    if (locked) return;
    setLocked(true);
    try {
      setStatus(`Scanning SKU: ${sku}…`);
      const { data: p } = await api.get(`/products/sku/${encodeURIComponent(sku)}`);
      const moq = p.moq ?? 1;
      add({
        productId: p.id,
        sku: p.sku,
        name: p.name,
        qty: moq,
        unitPrice: unitPriceForQty(p, moq),
        moq: p.moq,
        packSize: p.packSize,
        unit: p.unit,
        vendorId: p.vendorId,
      });
      log('scan.add', { sku });
      setStatus(`Added ${p.name} to Cart.`);
      setManualOpen(false);
      navigation.navigate('Cart');
    } catch {
      setStatus(`SKU "${sku}" not found in catalog. Try manual entry.`);
      setTimeout(() => {
        setLocked(false);
        setStatus('Align barcode or QR within frame');
      }, 2200);
    }
  };

  const onScan = ({ data }: { data: string }) => {
    if (locked || manualOpen) return;
    handleLookup(data);
  };

  return (
    <View style={s.container}>
      {/* Active Camera View */}
      <CameraView
        style={StyleSheet.absoluteFill}
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: ['qr', 'ean13', 'code128', 'upc_a'] }}
        onBarcodeScanned={onScan}
      />

      {/* Top Controls Overlay */}
      <View style={s.topControls}>
        <Pressable style={s.iconButton} onPress={() => navigation.goBack()}>
          <Feather name="x" size={20} color="#FFFFFF" />
        </Pressable>

        <View style={s.hudPill}>
          <View style={s.liveDot} />
          <Text style={s.hudText}>ACTIVE SCANNER</Text>
        </View>

        <Pressable style={s.iconButton} onPress={() => setTorch(!torch)}>
          <Ionicons name={torch ? 'flashlight' : 'flashlight-outline'} size={20} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Modern Viewfinder Reticle */}
      <View style={s.viewfinderContainer}>
        <View style={s.reticleBox}>
          {/* 4 Corner brackets */}
          <View style={[s.corner, s.cornerTL]} />
          <View style={[s.corner, s.cornerTR]} />
          <View style={[s.corner, s.cornerBL]} />
          <View style={[s.corner, s.cornerBR]} />

          {/* Laser Guide line */}
          <View style={s.laserLine} />
        </View>
        <Text style={s.hintText}>{status}</Text>
      </View>

      {/* Bottom Manual Entry Action */}
      <View style={s.bottomBar}>
        <Pressable style={s.manualBtn} onPress={() => setManualOpen(true)}>
          <Feather name="edit-3" size={16} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={s.manualBtnText}>Enter SKU Manually</Text>
        </Pressable>
      </View>

      {/* Manual Input Modal */}
      <ManualEntryModal
        visible={manualOpen}
        sku={manualSku}
        setSku={setManualSku}
        onClose={() => setManualOpen(false)}
        onLookup={handleLookup}
      />
    </View>
  );
}

export default function ScanScreen({ navigation }: any) {
  // expo-camera is loaded lazily: its native module may be absent (Expo Go
  // with mismatched SDK, or web where no camera view exists). A static import
  // would crash the whole app at startup, so resolve it on demand and fall
  // back to manual SKU entry.
  const [cam, setCam] = useState<CameraModule | null>(null);
  const [failed, setFailed] = useState(false);
  const [manualSku, setManualSku] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const add = useCart((st) => st.add);

  useEffect(() => {
    if (Platform.OS === 'web') {
      setFailed(true);
      return;
    }
    let cancelled = false;
    import('expo-camera')
      .then((m) => {
        if (!cancelled) setCam(m);
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
          log('scan.unavailable', { reason: 'native module missing' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const manualLookup = async (sku: string) => {
    try {
      const { data: p } = await api.get(`/products/sku/${encodeURIComponent(sku)}`);
      const moq = p.moq ?? 1;
      add({
        productId: p.id,
        sku: p.sku,
        name: p.name,
        qty: moq,
        unitPrice: unitPriceForQty(p, moq),
        moq: p.moq,
        packSize: p.packSize,
        unit: p.unit,
        vendorId: p.vendorId,
      });
      log('scan.add', { sku, manual: true });
      setManualOpen(false);
      navigation.navigate('Cart');
    } catch {
      setManualOpen(false);
    }
  };

  if (cam) {
    return (
      <ScanCameraView
        navigation={navigation}
        CameraView={cam.CameraView}
        useCameraPermissions={cam.useCameraPermissions}
      />
    );
  }

  return (
    <View style={s.center}>
      {failed ? (
        <>
          <View style={s.cameraIconWrap}>
            <Feather name="edit-3" size={34} color={C.primary} />
          </View>
          <Text style={s.permTitle}>
            {Platform.OS === 'web' ? 'Scanner Needs the Mobile App' : 'Camera Unavailable'}
          </Text>
          <Text style={s.permSub}>
            {Platform.OS === 'web'
              ? 'Live barcode scanning runs on warehouse devices. Enter the SKU manually to keep ordering.'
              : 'The camera module is not available in this build. Enter the SKU manually to keep ordering.'}
          </Text>
          <Pressable style={s.grantBtn} onPress={() => setManualOpen(true)}>
            <Text style={s.grantBtnText}>Enter SKU Manually</Text>
          </Pressable>
          <ManualEntryModal
            visible={manualOpen}
            sku={manualSku}
            setSku={setManualSku}
            onClose={() => setManualOpen(false)}
            onLookup={manualLookup}
          />
        </>
      ) : (
        <>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={[s.permText, { marginTop: 12 }]}>Initializing camera subsystem…</Text>
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  center: {
    flex: 1,
    backgroundColor: C.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  cameraIconWrap: {
    width: 72,
    height: 72,
    borderRadius: Radius.full,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  permTitle: { fontSize: 18, fontWeight: '900', color: C.ink, textAlign: 'center' },
  permSub: { color: C.muted, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  permText: { color: C.muted, fontWeight: '600' },
  grantBtn: {
    backgroundColor: C.primary,
    borderRadius: Radius.md,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 20,
    ...Shadows.glow,
  },
  grantBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },

  // Top Overlay
  topControls: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  hudPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.ok,
    marginRight: 6,
  },
  hudText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },

  // Reticle
  viewfinderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticleBox: {
    width: 260,
    height: 260,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderColor: C.primary,
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 8 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 8 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 8 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 8 },
  laserLine: {
    width: '90%',
    height: 2,
    backgroundColor: '#38BDF8',
    opacity: 0.8,
  },
  hintText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 24,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },

  // Bottom Bar
  bottomBar: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  manualBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    ...Shadows.lg,
  },
  manualBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13.5 },

  // Modal
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    ...Shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: C.ink },
  modalSub: { color: C.muted, fontSize: 12.5, marginTop: 4, marginBottom: Spacing.md },
  skuInput: {
    backgroundColor: C.surfaceAlt,
    borderWidth: 1,
    borderColor: C.lineStrong,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '700',
    color: C.ink,
  },
  lookupBtn: {
    backgroundColor: C.primary,
    borderRadius: Radius.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 14,
    ...Shadows.glow,
  },
  lookupBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
