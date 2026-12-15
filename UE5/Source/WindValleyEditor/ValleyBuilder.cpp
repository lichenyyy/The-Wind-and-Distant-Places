#include "ValleyBuilder.h"
#include "Editor.h"
#include "MaterialEditingLibrary.h"
#include "Materials/MaterialExpression.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "Landscape.h"
#include "LandscapeInfo.h"
#include "LandscapeProxy.h"
#include "Materials/MaterialInterface.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"

ALandscape* UValleyBuilder::BuildTerrain(UMaterialInterface* Ground)
{
    constexpr int32 N = 505;
    const FString File = FPaths::ProjectDir() / TEXT("SourceArt/Data/Valley.r16");
    UWorld* World = GEditor ? GEditor->GetEditorWorldContext().World() : nullptr;
    TArray<uint8> Bytes;
    if (!World || !Ground || !FFileHelper::LoadFileToArray(Bytes,*File) || Bytes.Num() != 2*N*N)
    {
        UE_LOG(LogTemp,Error,TEXT("Blossoms: missing editor world, surface or valid height field"));
        return nullptr;
    }
    for (TActorIterator<ALandscape> Existing(World); Existing; ++Existing)
    {
        UE_LOG(LogTemp,Error,TEXT("Blossoms: target level already contains a landscape"));
        return nullptr;
    }
    TMap<FGuid,TArray<uint16>> Heights;
    TArray<uint16>& Samples = Heights.Add(FGuid());
    Samples.SetNumUninitialized(N*N);
    for (int32 I=0; I<N*N; ++I) Samples[I] = uint16(Bytes[I*2]) | (uint16(Bytes[I*2+1])<<8);
    TMap<FGuid,TArray<FLandscapeImportLayerInfo>> Layers;
    Layers.Add(FGuid());
    ALandscape* Land = World->SpawnActor<ALandscape>();
    if (!Land) return nullptr;
    Land->SetActorLabel(TEXT("Valley | 8x8 components"));
    Land->SetActorTransform(FTransform(FRotator::ZeroRotator,FVector(-12600,-12600,0),FVector(50,50,40)));
    Land->LandscapeMaterial = Ground;
    Land->Import(FGuid::NewGuid(),0,0,N-1,N-1,1,63,Heights,*File,Layers,
        ELandscapeImportAlphamapType::Additive,TArrayView<const FLandscapeLayer>());
    Land->RegisterAllComponents();
    if (ULandscapeInfo* Info=Land->GetLandscapeInfo()) Info->UpdateLayerInfoMap(Land);
    Land->PostEditChange();
    Land->MarkPackageDirty();
    return Land;
}

// UE 5.5 hides MP_WorldPositionOffset from the reflected Python enum.
bool UValleyBuilder::ConnectWind(UMaterialExpression* Node)
{
    return Node && UMaterialEditingLibrary::ConnectMaterialProperty(Node,TEXT(""),MP_WorldPositionOffset);
}
