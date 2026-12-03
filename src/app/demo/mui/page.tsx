"use client";

import { useMemo, useState } from "react";
import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Paper,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    ThemeProvider,
    Typography,
    createTheme,
} from "@mui/material";
import { useTheme as useAppTheme } from "next-themes";
import { useProducts } from "@/hook/useProducts";
import type { Product } from "@/api/products";

// Material UI demo (Unit 1). A custom theme reuses the StockFacil brand color, radius and font,
// and follows the app's light/dark mode. The provider only wraps this page.
export default function MuiDemoPage() {
    const { resolvedTheme } = useAppTheme();
    const theme = useMemo(
        () =>
            createTheme({
                palette: {
                    mode: resolvedTheme === "dark" ? "dark" : "light",
                    primary: { main: "#2563eb" },
                    error: { main: "#dc2626" },
                },
                shape: { borderRadius: 10 },
                typography: { fontFamily: "var(--font-geist-sans), Arial, sans-serif", button: { textTransform: "none" } },
                components: {
                    MuiButton: { defaultProps: { disableElevation: true } },
                    MuiTableCell: { styleOverrides: { head: { fontWeight: 600 } } },
                },
            }),
        [resolvedTheme],
    );

    return (
        <ThemeProvider theme={theme}>
            <MuiInventory />
        </ThemeProvider>
    );
}

function MuiInventory() {
    const [search, setSearch] = useState("");
    const { data, isPending, isError, error } = useProducts({ search, limit: 8 });
    const [selected, setSelected] = useState<Product | null>(null);

    return (
        <Stack spacing={3}>
            <Box>
                <Typography variant="h5" component="h1" fontWeight={600}>
                    Products with Material UI
                </Typography>
                <Typography variant="body2" color="text.secondary">
                    TextField, Table, Chip and Dialog with a custom theme (brand color, rounded corners, no uppercase buttons).
                </Typography>
            </Box>

            <TextField
                label="Search by name or SKU"
                size="small"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{ maxWidth: 360 }}
            />

            {isPending && <CircularProgress size={28} aria-label="Loading products" />}
            {isError && <Alert severity="error">{error.message}</Alert>}

            {data && (
                <TableContainer component={Paper} variant="outlined">
                    <Table size="small" aria-label="Products">
                        <TableHead>
                            <TableRow>
                                <TableCell>SKU</TableCell>
                                <TableCell>Name</TableCell>
                                <TableCell align="right">Stock</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell />
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {data.data.map((product) => {
                                const low = product.stock < product.minStock;
                                return (
                                    <TableRow key={product.id} hover>
                                        <TableCell>{product.sku}</TableCell>
                                        <TableCell>{product.name}</TableCell>
                                        <TableCell align="right">{product.stock}</TableCell>
                                        <TableCell>
                                            <Chip size="small" label={low ? "Low stock" : "OK"} color={low ? "error" : "success"} variant="outlined" />
                                        </TableCell>
                                        <TableCell align="right">
                                            <Button size="small" onClick={() => setSelected(product)}>
                                                Details
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            <Dialog open={selected !== null} onClose={() => setSelected(null)} aria-labelledby="mui-dialog-title">
                <DialogTitle id="mui-dialog-title">{selected?.name}</DialogTitle>
                <DialogContent>
                    <DialogContentText component="div">
                        <p>SKU: {selected?.sku}</p>
                        <p>Category: {selected?.category.name}</p>
                        <p>Price: ${selected?.price.toFixed(2)}</p>
                        <p>
                            Stock: {selected?.stock} (minimum {selected?.minStock})
                        </p>
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setSelected(null)} variant="contained">
                        Close
                    </Button>
                </DialogActions>
            </Dialog>
        </Stack>
    );
}
