import { useEffect, useState } from "react"
import { useLocation, useParams } from "react-router-dom"
import { Check, ClipboardCopy, LoaderCircle, QrCode, WalletCards } from "lucide-react"
import { paymentService } from "../services/paymentApi"

const PAYMENT_TTL_MS = 2 * 60 * 1000

function createOrderId(tableId) {
    const table = String(tableId || "").replace(/[^a-z0-9-]/gi, "").slice(0, 24)
    const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 17)
    return `MESA-${table || "DIRETA"}-${timestamp}`
}

function getQrImageSource(value) {
    if (!value) return null
    if (value.startsWith("data:image/") || /^https?:\/\//i.test(value)) return value
    return `data:image/png;base64,${value}`
}

export default function Payment() {
    const location = useLocation()
    const { tableId } = useParams()
    const query = new URLSearchParams(location.search)
    const mesa = tableId || query.get("mesa")
    const [pedidoId, setPedidoId] = useState(() => query.get("pedidoId") || createOrderId(mesa))
    const [cliente, setCliente] = useState(() => query.get("cliente") || "")
    const [cpfCnpj, setCpfCnpj] = useState("")
    const [valor, setValor] = useState(() => query.get("valor") || "")
    const [charge, setCharge] = useState(null)
    const [error, setError] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [copied, setCopied] = useState(false)
    const [expiresAt, setExpiresAt] = useState(null)
    const [remainingSeconds, setRemainingSeconds] = useState(null)

    const digitsOnly = (value) => value.replace(/\D/g, "")
    const qrImageSource = getQrImageSource(
        charge?.qrCodeImagem || charge?.qrCode || charge?.encodedImage || charge?.pedido?.qrCode
    )
    const pixCode = charge?.codigoPix || charge?.pix || ""

    useEffect(() => {
        if (!charge || expiresAt === null) return undefined

        const updateCountdown = () => {
            setRemainingSeconds(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)))
        }

        const countdownInterval = window.setInterval(updateCountdown, 1000)
        const expirationTimeout = window.setTimeout(() => {
            const currentUrl = new URL(window.location.href)
            currentUrl.searchParams.delete("cliente")
            currentUrl.searchParams.delete("cpfCnpj")
            currentUrl.searchParams.delete("valor")
            currentUrl.searchParams.delete("pedidoId")
            window.location.replace(`${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`)
        }, Math.max(0, expiresAt - Date.now()))

        return () => {
            window.clearInterval(countdownInterval)
            window.clearTimeout(expirationTimeout)
        }
    }, [charge, expiresAt])

    async function handleSubmit(event) {
        event.preventDefault()
        setError("")
        setCharge(null)
        setCopied(false)
        setExpiresAt(null)
        setRemainingSeconds(null)

        const amount = Number(valor.replace(",", "."))
        const taxId = digitsOnly(cpfCnpj)
        if (!cliente.trim() || !pedidoId.trim()) {
            setError("Preencha o nome do cliente e o identificador do pedido.")
            return
        }
        if (!Number.isFinite(amount) || amount < 5) {
            setError("O valor mínimo para gerar Pix é R$ 5,00.")
            return
        }
        if (![11, 14].includes(taxId.length)) {
            setError("Informe um CPF com 11 dígitos ou CNPJ com 14 dígitos.")
            return
        }

        setIsSubmitting(true)
        try {
            const result = await paymentService.createPixCharge({
                valor: amount,
                pedidoId: pedidoId.trim(),
                cliente: cliente.trim(),
                cpfCnpj: taxId
            })
            const receivedAt = Date.now()
            const apiExpiration = Date.parse(result.expiracao || result.expirationDate || "")
            const maximumExpiration = receivedAt + PAYMENT_TTL_MS
            const chargeExpiresAt = Number.isFinite(apiExpiration)
                ? Math.min(apiExpiration, maximumExpiration)
                : maximumExpiration
            setExpiresAt(chargeExpiresAt)
            setRemainingSeconds(Math.max(0, Math.ceil((chargeExpiresAt - receivedAt) / 1000)))
            setCharge(result)
        } catch (requestError) {
            console.error("Erro ao gerar cobrança Pix:", requestError)
            setError(requestError.message || "Não foi possível gerar a cobrança Pix.")
        } finally {
            setIsSubmitting(false)
        }
    }

    async function copyPixCode() {
        try {
            await navigator.clipboard.writeText(pixCode)
            setCopied(true)
        } catch (copyError) {
            console.error("Erro ao copiar código Pix:", copyError)
            setError("Não foi possível copiar o código Pix. Selecione e copie o código manualmente.")
        }
    }

    return (
        <main className="min-h-screen bg-[#0a0a0a] px-4 py-10 text-white">
            <div className="mx-auto w-full max-w-xl">
                <header className="mb-8 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-400">
                        <WalletCards size={32} />
                    </div>
                    <p className="text-xs font-black uppercase tracking-[0.3em] text-orange-400">Hero's Burger</p>
                    <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Pagamento Pix</h1>
                    <p className="mt-2 text-sm text-gray-400">
                        {mesa ? `Cobrança identificada para a mesa ${mesa}.` : "Gere uma cobrança Pix sem passar pelo fluxo do cardápio."}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-amber-300">
                        A cobrança Pix expira em até 2 minutos. Ao expirar, a tela será atualizada e os dados serão limpos.
                    </p>
                </header>

                <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl sm:p-8">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label htmlFor="cliente" className="mb-2 block text-sm font-bold text-gray-200">Nome do cliente</label>
                            <input
                                id="cliente"
                                autoComplete="name"
                                required
                                value={cliente}
                                onChange={(event) => setCliente(event.target.value)}
                                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none transition focus:border-orange-400"
                                placeholder="Nome completo"
                            />
                        </div>

                        <div>
                            <label htmlFor="cpfCnpj" className="mb-2 block text-sm font-bold text-gray-200">CPF ou CNPJ</label>
                            <input
                                id="cpfCnpj"
                                inputMode="numeric"
                                autoComplete="off"
                                required
                                value={cpfCnpj}
                                onChange={(event) => setCpfCnpj(event.target.value.replace(/\D/g, "").slice(0, 14))}
                                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none transition focus:border-orange-400"
                                placeholder="Somente números"
                            />
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label htmlFor="valor" className="mb-2 block text-sm font-bold text-gray-200">Valor (R$)</label>
                                <input
                                    id="valor"
                                    type="number"
                                    min="5"
                                    step="0.01"
                                    inputMode="decimal"
                                    required
                                    value={valor}
                                    onChange={(event) => setValor(event.target.value)}
                                    className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none transition focus:border-orange-400"
                                    placeholder="0,00"
                                />
                            </div>
                            <div>
                                <label htmlFor="pedidoId" className="mb-2 block text-sm font-bold text-gray-200">ID do pedido</label>
                                <input
                                    id="pedidoId"
                                    required
                                    value={pedidoId}
                                    onChange={(event) => setPedidoId(event.target.value)}
                                    className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none transition focus:border-orange-400"
                                />
                            </div>
                        </div>

                        {error && (
                            <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm font-semibold text-red-300">
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-4 font-black text-black transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isSubmitting ? <LoaderCircle size={20} className="animate-spin" /> : <QrCode size={20} />}
                            {isSubmitting ? "Gerando cobrança..." : "Gerar cobrança Pix"}
                        </button>
                    </form>

                    {charge && (
                        <div className="mt-8 border-t border-white/10 pt-7">
                            <div className="mb-5 flex items-center gap-2 text-green-400">
                                <Check size={20} />
                                <h2 className="font-black">Cobrança criada</h2>
                            </div>
                            <p role="timer" aria-live="polite" className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-center text-sm font-bold text-amber-200">
                                Tempo restante: {Math.floor((remainingSeconds ?? 120) / 60)}:{String((remainingSeconds ?? 120) % 60).padStart(2, "0")}
                            </p>
                            <p className="mb-5 text-sm text-gray-300">
                                {Number(charge.valor ?? valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                                {charge.expiracao && (
                                    <span className="block pt-1 text-xs text-gray-500">
                                        Expira em {new Date(charge.expiracao).toLocaleString("pt-BR")}
                                    </span>
                                )}
                            </p>

                            {qrImageSource ? (
                                <img src={qrImageSource} alt="QR Code Pix para pagamento" className="mx-auto mb-5 w-56 rounded-xl bg-white p-3" />
                            ) : (
                                <p className="mb-5 text-sm text-amber-300">A API não retornou o QR Code. Use o código Pix copia e cola abaixo, se disponível.</p>
                            )}

                            {pixCode && (
                                <div>
                                    <label htmlFor="pixCode" className="mb-2 block text-xs font-bold uppercase tracking-wider text-gray-400">Pix copia e cola</label>
                                    <textarea
                                        id="pixCode"
                                        readOnly
                                        value={pixCode}
                                        rows={4}
                                        className="w-full resize-none rounded-xl border border-white/10 bg-black/40 p-3 text-xs text-gray-200"
                                    />
                                    <button
                                        type="button"
                                        onClick={copyPixCode}
                                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-bold transition hover:bg-white/10"
                                    >
                                        {copied ? <Check size={17} /> : <ClipboardCopy size={17} />}
                                        {copied ? "Código copiado" : "Copiar código Pix"}
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </section>
                <p className="mt-5 text-center text-xs text-gray-600">Cobranças Pix com valor mínimo de R$ 5,00.</p>
            </div>
        </main>
    )
}
