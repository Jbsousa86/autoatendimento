const PAYMENT_API_URL = import.meta.env.VITE_PAYMENT_API_URL

export const paymentService = {
    async createPixCharge({ valor, pedidoId, cliente, cpfCnpj }) {
        if (!PAYMENT_API_URL) {
            throw new Error("Configure VITE_PAYMENT_API_URL com a URL completa do endpoint /gerar-pix.")
        }

        let response
        try {
            response = await fetch(PAYMENT_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({ valor: Number(valor), pedidoId, cliente, cpfCnpj })
            })
        } catch (error) {
            if (error instanceof TypeError) {
                throw new Error("Não foi possível conectar à API. Verifique se a URL está correta, se o serviço está acessível e se o CORS permite a origem deste app.")
            }
            throw error
        }

        let result
        try {
            result = await response.json()
        } catch {
            throw new Error("A API de pagamento retornou uma resposta inválida.")
        }

        if (!response.ok) {
            throw new Error(result?.error || `Falha ao gerar Pix (HTTP ${response.status}).`)
        }

        return result
    }
}
